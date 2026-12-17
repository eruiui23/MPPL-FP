import { DatabaseSync } from "node:sqlite";

export const K_ANONYMITY_THRESHOLD = 5;

export interface MatchResult {
  score: number;
  breakdown: {
    skkni: number;
    local: number;
    k3: number;
    city: number;
  };
  matchedCompetencies: string[];
  missingCompetencies: string[];
  hasValidK3: boolean;
  k3GatePassed: boolean;
}

export function evaluateMatch(
  db: DatabaseSync,
  graduateId: number,
  vacancyId: number
): MatchResult {
  const grad = db
    .prepare("SELECT id, city FROM graduate_profiles WHERE id = ?")
    .get(graduateId) as { id: number; city: string } | undefined;
  const vac = db
    .prepare("SELECT id, city, required_competency_ids, require_k3_bki FROM vacancies WHERE id = ?")
    .get(vacancyId) as
    | { id: number; city: string; required_competency_ids: string; require_k3_bki: number }
    | undefined;

  if (!grad || !vac) {
    throw new Error("Graduate atau lowongan tidak ditemukan.");
  }

  const reqIds: number[] = JSON.parse(vac.required_competency_ids || "[]");
  const gradCompRows = db
    .prepare(
      `SELECT gc.competency_id, cs.code, cs.name, cs.is_local_tag
       FROM graduate_competencies gc
       JOIN competency_standards cs ON cs.id = gc.competency_id
       WHERE gc.graduate_id = ?`
    )
    .all(graduateId) as Array<{ competency_id: number; code: string; name: string; is_local_tag: number }>;

  const gradCompSet = new Set(gradCompRows.map((r) => r.competency_id));

  const reqCompRows = reqIds.length
    ? (db
        .prepare(
          `SELECT id, code, name, is_local_tag FROM competency_standards WHERE id IN (${reqIds
            .map(() => "?")
            .join(",")})`
        )
        .all(...reqIds) as Array<{ id: number; code: string; name: string; is_local_tag: number }>)
    : [];

  const coreReqs = reqCompRows.filter((c) => c.is_local_tag === 0);
  const localReqs = reqCompRows.filter((c) => c.is_local_tag === 1);

  const matchedCore = coreReqs.filter((c) => gradCompSet.has(c.id));
  const matchedLocal = localReqs.filter((c) => gradCompSet.has(c.id));

  const skkniScore =
    coreReqs.length === 0 ? 50 : Math.round((matchedCore.length / coreReqs.length) * 50);
  const localScore =
    localReqs.length === 0 ? 15 : Math.round((matchedLocal.length / localReqs.length) * 15);

  // Active & Verified K3 / BKI / BNSP / BST check
  const today = new Date().toISOString().slice(0, 10);
  const validCert = db
    .prepare(
      `SELECT id FROM certifications
       WHERE graduate_id = ? AND status = 'VERIFIED' AND valid_until >= ?
       LIMIT 1`
    )
    .get(graduateId, today) as { id: number } | undefined;

  const hasValidK3 = Boolean(validCert);
  const k3GatePassed = vac.require_k3_bki === 0 ? true : hasValidK3;
  const k3Score = hasValidK3 ? 20 : vac.require_k3_bki === 0 ? 15 : 0;
  const cityScore = grad.city === vac.city ? 15 : 5;

  const matchedCompetencies = reqCompRows
    .filter((c) => gradCompSet.has(c.id))
    .map((c) => `${c.code} — ${c.name}`);
  const missingCompetencies = reqCompRows
    .filter((c) => !gradCompSet.has(c.id))
    .map((c) => `${c.code} — ${c.name}`);

  return {
    score: Math.min(100, skkniScore + localScore + k3Score + cityScore),
    breakdown: {
      skkni: skkniScore,
      local: localScore,
      k3: k3Score,
      city: cityScore,
    },
    matchedCompetencies,
    missingCompetencies,
    hasValidK3,
    k3GatePassed,
  };
}

export function getAnonymizedDemandGap(db: DatabaseSync, cityFilter?: string) {
  const params: string[] = [];
  let whereDemand = "";
  let whereSupply = "";
  if (cityFilter && cityFilter !== "ALL") {
    whereDemand = "WHERE d.city = ?";
    whereSupply = "WHERE gp.city = ?";
    params.push(cityFilter);
  }

  const demandRows = db
    .prepare(
      `SELECT cs.id as competency_id, cs.code, cs.name, cs.category,
              SUM(d.headcount_needed) as raw_demand,
              COUNT(DISTINCT d.institution_id) as company_count
       FROM demand_forecasts d
       JOIN competency_standards cs ON cs.id = d.competency_id
       ${whereDemand}
       GROUP BY cs.id
       ORDER BY company_count DESC, raw_demand DESC`
    )
    .all(...params) as Array<{
    competency_id: number;
    code: string;
    name: string;
    category: string;
    raw_demand: number;
    company_count: number;
  }>;

  const supplyRows = db
    .prepare(
      `SELECT gc.competency_id, COUNT(DISTINCT gc.graduate_id) as supply_count
       FROM graduate_competencies gc
       JOIN graduate_profiles gp ON gp.id = gc.graduate_id
       ${whereSupply}
       GROUP BY gc.competency_id`
    )
    .all(...params) as Array<{ competency_id: number; supply_count: number }>;

  const supplyMap = new Map(supplyRows.map((s) => [s.competency_id, s.supply_count]));

  // Privacy Engine: enforce k-anonymity >= 5 distinct institutions!
  return demandRows.map((r) => {
    const privacyLocked = r.company_count < K_ANONYMITY_THRESHOLD;
    const supply = supplyMap.get(r.competency_id) || 0;
    return {
      competency_id: r.competency_id,
      code: r.code,
      name: r.name,
      category: r.category,
      company_count: r.company_count,
      k_threshold: K_ANONYMITY_THRESHOLD,
      privacy_locked: privacyLocked,
      total_demand: privacyLocked ? null : r.raw_demand,
      supply_graduates: supply,
      gap: privacyLocked ? null : r.raw_demand - supply,
    };
  });
}

export function getMovMetrics(db: DatabaseSync, cityFilter?: string) {
  const hasCity = Boolean(cityFilter && cityFilter !== "ALL");
  const cityArgs = hasCity ? [cityFilter!] : [];

  const totalGrads = (
    db
      .prepare(`SELECT COUNT(*) as c FROM graduate_profiles ${hasCity ? "WHERE city = ?" : ""}`)
      .get(...cityArgs) as { c: number }
  ).c;

  const tracerRows = db
    .prepare(
      `SELECT tr.*
       FROM tracer_responses tr
       JOIN graduate_profiles gp ON gp.id = tr.graduate_id
       ${hasCity ? "WHERE gp.city = ?" : ""}`
    )
    .all(...cityArgs) as Array<{
    graduate_id: number;
    work_status: string;
    is_field_matched: number;
    wait_time_months: number;
    verification_status: string;
  }>;

  const uniqueRespondents = new Set(tracerRows.map((t) => t.graduate_id)).size;
  const employed = tracerRows.filter(
    (t) => t.work_status === "BEKERJA" || t.work_status === "WIRAUSAHA"
  );
  const matched = employed.filter((t) => t.is_field_matched === 1);
  const verifiedTracers = tracerRows.filter((t) => t.verification_status !== "SELF_REPORTED");

  const waitTimes = employed
    .map((t) => Number(t.wait_time_months))
    .filter((v) => v > 0)
    .sort((a, b) => a - b);
  const medianWait =
    waitTimes.length === 0
      ? 5.0
      : waitTimes.length % 2 === 1
      ? waitTimes[Math.floor(waitTimes.length / 2)]
      : Number(
          ((waitTimes[waitTimes.length / 2 - 1] + waitTimes[waitTimes.length / 2]) / 2).toFixed(1)
        );

  const totalIndustry = (
    db
      .prepare(
        `SELECT COUNT(*) as c FROM institutions WHERE type IN ('GALANGAN','PELABUHAN') ${
          hasCity ? "AND city = ?" : ""
        }`
      )
      .get(...cityArgs) as { c: number }
  ).c;

  const activeIndustry = (
    db
      .prepare(
        `SELECT COUNT(DISTINCT id) as c FROM (
           SELECT institution_id as id FROM demand_forecasts ${hasCity ? "WHERE city = ?" : ""}
           UNION
           SELECT institution_id as id FROM vacancies ${hasCity ? "WHERE city = ?" : ""}
         )`
      )
      .get(...(hasCity ? [cityFilter!, cityFilter!] : [])) as { c: number }
  ).c;

  const employedPct = tracerRows.length ? Math.round((employed.length / tracerRows.length) * 100) : 0;
  const matchedPct = employed.length ? Math.round((matched.length / employed.length) * 100) : 0;
  const tracerRespPct = totalGrads ? Math.round((uniqueRespondents / totalGrads) * 100) : 0;
  const activeCompPct = totalIndustry ? Math.round((activeIndustry / totalIndustry) * 100) : 0;

  return {
    counts: {
      totalGrads,
      uniqueRespondents,
      verifiedTracers: verifiedTracers.length,
      totalTracers: tracerRows.length,
      activeIndustry,
      totalIndustry,
    },
    indicators: [
      {
        key: "employed_6m",
        label: "Lulusan Bekerja/Berusaha <= 6 Bln",
        unit: "%",
        baseline: 55,
        current: employedPct,
        target6m: 70,
        target12m: 75,
        higherIsBetter: true,
      },
      {
        key: "field_matched",
        label: "Kesesuaian Bidang Kerja",
        unit: "%",
        baseline: 48,
        current: matchedPct,
        target6m: 65,
        target12m: 70,
        higherIsBetter: true,
      },
      {
        key: "median_wait",
        label: "Median Waktu Memperoleh Kerja",
        unit: "bln",
        baseline: 5.0,
        current: medianWait,
        target6m: 4.0,
        target12m: 3.0,
        higherIsBetter: false,
      },
      {
        key: "tracer_response",
        label: "Respons Tracer Study (3–24 Bln)",
        unit: "%",
        baseline: 42,
        current: tracerRespPct,
        target6m: 75,
        target12m: 80,
        higherIsBetter: true,
      },
      {
        key: "active_companies",
        label: "Perusahaan Aktif Berpartisipasi",
        unit: "%",
        baseline: 35,
        current: activeCompPct,
        target6m: 65,
        target12m: 75,
        higherIsBetter: true,
      },
    ],
  };
}
