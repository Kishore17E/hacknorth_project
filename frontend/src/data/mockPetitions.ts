/**
 * ⚠️ SYNTHETIC DEMO DATASET: mock mode only.
 *
 * Every petition here is invented for the hackathon demo. Texts, summaries, departments,
 * urgency levels and reasons were written by hand (not produced by any model). Places are
 * real locality names with jittered, approximate coordinates; none of these are real reports.
 * Generation is seeded, so the dataset is identical on every load.
 */
import type { Department, Evidence, Petition, Status, TimelineEvent, Urgency } from '../types/petition'
import { illustrativeEvidence } from './illustrativeEvidence'
import { STATUSES } from '../types/petition'
import { DEMO_LOCATIONS, type DemoLocation } from './locations'

interface Template {
  c: string
  d: Department
  u: Urgency
  title: string
  text: string // {loc} is replaced by the locality
  summary: string
  reason: string
}

const T: Template[] = [
  // Water
  { c: 'Pipeline leak', d: 'Water', u: 'High', title: 'Pipe leaking near {loc}', text: 'A water pipe has burst near {loc}. Clean water has been flowing onto the road since morning and the area is getting flooded.', summary: 'Burst water pipe flooding the road near {loc}', reason: 'Ongoing loss of treated water and a slipping hazard on a busy road.' },
  { c: 'No supply', d: 'Water', u: 'Critical', title: 'No water supply for four days', text: 'There has been no drinking water supply in our street in {loc} for four days. Elderly residents and children are suffering and tankers are charging a lot.', summary: 'No drinking water supply for four days in {loc}', reason: 'Essential service outage for more than 72 hours affecting elderly residents and children.' },
  { c: 'Contaminated water', d: 'Water', u: 'High', title: 'Muddy, foul-smelling tap water', text: 'Tap water in {loc} has been muddy and smells bad for a week, since the pipeline work. Several people have stomach problems.', summary: 'Contaminated tap water in {loc} after pipeline work', reason: 'Possible contamination of drinking water with illness reported.' },
  { c: 'Low pressure', d: 'Water', u: 'Medium', title: 'Very low water pressure', text: 'Water comes for only twenty minutes in the morning in {loc} with very low pressure. Upper floors get nothing.', summary: 'Low water pressure and short supply window in {loc}', reason: 'Recurring partial disruption of an essential service.' },
  { c: 'Tap repair', d: 'Water', u: 'Low', title: 'Public tap needs a new valve', text: 'The public tap near the {loc} park has a loose valve. Please replace it when possible.', summary: 'Loose valve on public tap near {loc} park', reason: 'Minor maintenance request with no outage.' },
  // Roads
  { c: 'Pothole', d: 'Roads', u: 'High', title: 'Deep pothole causing accidents', text: 'A deep pothole on the main road in {loc} has caused two bike accidents this week. It is invisible at night when it fills with rain water.', summary: 'Deep pothole causing two-wheeler accidents in {loc}', reason: 'Accidents already reported; continued risk of injury.' },
  { c: 'Footpath damage', d: 'Roads', u: 'Medium', title: 'Broken footpath tiles', text: 'Footpath tiles in {loc} are broken and uneven. Elderly pedestrians trip often.', summary: 'Broken footpath tiles in {loc} causing trips', reason: 'Pedestrian injury risk, moderate.' },
  { c: 'Traffic signal', d: 'Roads', u: 'High', title: 'Traffic signal not working', text: 'The traffic signal at the {loc} junction has not worked for three days. Vehicles cross from all sides and it is unsafe for school children.', summary: 'Traffic signal out at {loc} junction for three days', reason: 'Safety risk at a busy junction used by school children.' },
  { c: 'Road marking', d: 'Roads', u: 'Low', title: 'Repaint zebra crossing', text: 'The zebra crossing near the {loc} school has faded. Please repaint it.', summary: 'Faded zebra crossing near {loc} school', reason: 'Improvement request; no immediate hazard described.' },
  { c: 'Unfinished road work', d: 'Roads', u: 'Medium', title: 'Road dug up and left open', text: 'The road in {loc} was dug up for cable work two weeks ago and has not been relaid. Dust is everywhere.', summary: 'Road left dug up after cable work in {loc}', reason: 'Prolonged disruption with dust and access problems.' },
  // Electricity
  { c: 'Live wire', d: 'Electricity', u: 'Critical', title: 'Live wire hanging over road', text: 'After the storm an electric wire is hanging very low over the road in {loc} and sparking. Children walk under it to school.', summary: 'Low-hanging sparking live wire over road in {loc}', reason: 'Immediate electrocution hazard on a route used by children.' },
  { c: 'Streetlight outage', d: 'Electricity', u: 'High', title: 'Streetlights out for two weeks', text: 'All streetlights on our road in {loc} have been off for two weeks. It is completely dark and a chain snatching happened last week.', summary: 'Streetlights out for two weeks in {loc}', reason: 'Lighting failure with a related crime incident reported.' },
  { c: 'Power cut', d: 'Electricity', u: 'Medium', title: 'Daily evening power cuts', text: 'We have power cuts every evening between 7 and 9 pm in {loc}. Students cannot study for exams.', summary: 'Daily evening power cuts in {loc}', reason: 'Recurring outage, inconvenience without a safety risk.' },
  { c: 'Transformer fault', d: 'Electricity', u: 'Medium', title: 'Transformer making loud noise', text: 'The transformer near {loc} market makes a loud humming noise and voltage keeps fluctuating, damaging appliances.', summary: 'Noisy transformer and voltage fluctuation near {loc} market', reason: 'Equipment fault causing property damage; monitor for escalation.' },
  // Sanitation
  { c: 'Garbage collection', d: 'Sanitation', u: 'Medium', title: 'Garbage not collected for a week', text: 'Garbage bins in {loc} have not been cleared for a week. The smell is unbearable and stray dogs scatter waste on the road.', summary: 'Garbage uncollected for a week in {loc}', reason: 'Hygiene problem with health risk; no immediate danger.' },
  { c: 'Sewage overflow', d: 'Sanitation', u: 'Critical', title: 'Sewage entering homes', text: 'Sewage is overflowing from a manhole in {loc} and sewage entering homes on our street. Children are falling sick.', summary: 'Manhole overflow with sewage entering homes in {loc}', reason: 'Sewage entering homes with illness reported: public-health hazard.' },
  { c: 'Blocked drain', d: 'Sanitation', u: 'High', title: 'Blocked drain overflowing', text: 'The storm drain in {loc} is blocked with plastic and overflowing onto the road after every rain.', summary: 'Blocked storm drain overflowing in {loc}', reason: 'Overflow and waterlogging with disease risk.' },
  { c: 'Dustbin request', d: 'Sanitation', u: 'Low', title: 'Request extra dustbins', text: 'Please place more dustbins near the {loc} bus stop. People throw litter on the road.', summary: 'Request for extra dustbins at {loc} bus stop', reason: 'Improvement request, no service failure.' },
  // Health
  { c: 'Mosquito / dengue', d: 'Health', u: 'High', title: 'Dengue cases and mosquito breeding', text: 'Stagnant water in an empty plot in {loc} is breeding mosquitoes. Three people in our street have dengue.', summary: 'Mosquito breeding with dengue cases in {loc}', reason: 'Disease cases reported alongside a breeding source.' },
  { c: 'Health centre', d: 'Health', u: 'Medium', title: 'Primary health centre understaffed', text: 'The primary health centre in {loc} has only one doctor in the evening and patients wait for hours.', summary: 'Long waits at understaffed {loc} health centre', reason: 'Service quality issue without an emergency described.' },
  { c: 'Stray dog bites', d: 'Health', u: 'High', title: 'Stray dog bites near school', text: 'Two children were bitten by stray dogs near the {loc} school this week. The dogs are aggressive in the mornings.', summary: 'Stray dog bites reported near {loc} school', reason: 'Injuries to children with continued risk.' },
  { c: 'Fogging request', d: 'Health', u: 'Low', title: 'Fogging schedule request', text: 'Please share the mosquito fogging schedule for {loc} so residents can prepare.', summary: 'Request for fogging schedule in {loc}', reason: 'Information request.' },
  // Police
  { c: 'Chain snatching', d: 'Police', u: 'High', title: 'Chain snatching incidents', text: 'There have been two chain snatching incidents near {loc} in the evenings this month. Women feel unsafe walking home.', summary: 'Repeated evening chain snatching near {loc}', reason: 'Repeated crime affecting public safety.' },
  { c: 'Public nuisance', d: 'Police', u: 'Medium', title: 'Late-night noise and drinking', text: 'Groups gather near the {loc} ground late at night, drinking and making noise until 2 am.', summary: 'Late-night drinking and noise at {loc} ground', reason: 'Public nuisance; no violence reported.' },
  { c: 'Assault', d: 'Police', u: 'Critical', title: 'Assault outside market', text: 'A shopkeeper was assaulted outside {loc} market last night and the group threatened to return.', summary: 'Assault and threats outside {loc} market', reason: 'Violent incident with a threat of recurrence.' },
  { c: 'Illegal parking', d: 'Police', u: 'Low', title: 'Illegal parking on service lane', text: 'Cars are parked illegally on the {loc} service lane every day, blocking residents.', summary: 'Daily illegal parking blocking {loc} service lane', reason: 'Inconvenience without a safety risk.' },
]

/** Planted clusters: several citizens reporting the same problem in one place. */
const CLUSTERS: { loc: string; c: string; texts: [string, string][]; d: Department; u: Urgency; reason: string; ages: number[] }[] = [
  {
    loc: 'Central Bus Stand, Gandhipuram', c: 'Pipeline leak', d: 'Water', u: 'High', ages: [30, 54, 75],
    reason: 'Ongoing loss of treated water at a high-footfall location; slipping hazard.',
    texts: [
      ['Water pipeline leaking at Central Bus Stand', 'The water pipeline near the Central Bus Stand entrance is leaking badly. Water is wasted all day and passengers slip on the wet floor.'],
      ['Leak near bus stand platform 3', 'There is a leaking water pipe near platform 3 of the Gandhipuram bus stand. The puddle keeps growing.'],
      ['Wasted water near Central Bus Stand', 'Clean water is leaking from a pipe near the Central Bus Stand toilets for two days. Nobody has come to fix it.'],
    ],
  },
  {
    loc: 'Peelamedu', c: 'Pothole', d: 'Roads', u: 'High', ages: [20, 70, 140, 200],
    reason: 'Repeated reports of potholes on the same stretch with accident risk.',
    texts: [
      ['Potholes on Avinashi Road service lane', 'Multiple potholes on the Avinashi Road service lane in Peelamedu. Two-wheelers swerve dangerously.'],
      ['Pothole near Peelamedu signal', 'A big pothole near the Peelamedu signal damaged my scooter wheel yesterday.'],
      ['Road full of potholes, Peelamedu', 'The road behind Peelamedu market is full of potholes after the rain and an auto overturned.'],
      ['Dangerous pothole, Peelamedu', 'A dangerous pothole near the Peelamedu bus stop has caused an accident. Please repair it.'],
    ],
  },
  {
    loc: 'Ukkadam', c: 'Garbage collection', d: 'Sanitation', u: 'Medium', ages: [10, 48, 96, 160],
    reason: 'Recurring uncollected waste reported by several residents in the same area.',
    texts: [
      ['Garbage piling up at Ukkadam', 'Garbage is piling up near the Ukkadam lake road and has not been collected for days.'],
      ['Waste dumped near Ukkadam bus stand', 'Waste is being dumped near the Ukkadam bus stand every night. The smell is terrible.'],
      ['Overflowing bins in Ukkadam', 'The garbage bins in Ukkadam are overflowing and dogs scatter the waste on the road.'],
      ['Garbage not cleared, Ukkadam', 'Garbage on our street in Ukkadam has not been cleared for a week.'],
    ],
  },
  {
    loc: 'Saibaba Colony', c: 'Mosquito / dengue', d: 'Health', u: 'High', ages: [16, 60, 110],
    reason: 'Several dengue-related reports from one locality suggest a local outbreak.',
    texts: [
      ['Dengue cases in Saibaba Colony', 'Four dengue cases in our street in Saibaba Colony this month. Mosquitoes everywhere in the evening.'],
      ['Mosquito breeding in vacant plot', 'A vacant plot in Saibaba Colony is full of stagnant water and mosquitoes. My son has dengue.'],
      ['Need fogging urgently, Saibaba Colony', 'Please do mosquito fogging in Saibaba Colony urgently. Many fever and dengue cases.'],
    ],
  },
]

/** Petitions written in Indian languages, with hand-written English translations (synthetic). */
const MULTILINGUAL: { lang: string; loc: string; c: string; d: Department; u: Urgency; text: string; en: string; reason: string; age: number }[] = [
  { lang: 'ta', loc: 'Central Bus Stand, Gandhipuram', c: 'Pipeline leak', d: 'Water', u: 'High', age: 40, text: 'மத்திய பேருந்து நிலையம் அருகே குடிநீர் குழாய் உடைந்து தண்ணீர் வீணாகிறது. இரண்டு நாட்களாக யாரும் சரிசெய்யவில்லை.', en: 'The drinking water pipe near the Central Bus Stand is broken and water is being wasted. Nobody has fixed it for two days.', reason: 'Ongoing loss of treated water at a high-footfall location.' },
  { lang: 'ta', loc: 'Ukkadam', c: 'Garbage collection', d: 'Sanitation', u: 'Medium', age: 30, text: 'உக்கடம் பகுதியில் ஒரு வாரமாக குப்பை அள்ளப்படவில்லை. துர்நாற்றம் தாங்க முடியவில்லை.', en: 'Garbage has not been collected in Ukkadam for a week. The smell is unbearable.', reason: 'Recurring uncollected waste with hygiene risk.' },
  { lang: 'hi', loc: 'Peelamedu', c: 'Pothole', d: 'Roads', u: 'High', age: 55, text: 'पीलमेडु सिग्नल के पास बड़ा गड्ढा है, कल रात एक बाइक सवार गिर गया।', en: 'There is a big pothole near the Peelamedu signal; a bike rider fell last night.', reason: 'Accident already reported; continued risk of injury.' },
  { lang: 'hi', loc: 'Saibaba Colony', c: 'Mosquito / dengue', d: 'Health', u: 'High', age: 26, text: 'साईबाबा कॉलोनी में डेंगू के कई मामले हैं, शाम को मच्छर बहुत हैं।', en: 'There are many dengue cases in Saibaba Colony and lots of mosquitoes in the evening.', reason: 'Disease cases reported in a locality with other dengue reports.' },
  { lang: 'te', loc: 'Race Course', c: 'Live wire', d: 'Electricity', u: 'Critical', age: 6, text: 'రేస్ కోర్స్ దగ్గర విద్యుత్ తీగ తెగి రోడ్డుపై పడి ఉంది. పిల్లలు ఆ దారిలో స్కూల్‌కి వెళ్తారు.', en: 'An electric wire has snapped and is lying on the road near Race Course. Children use that route to school.', reason: 'Immediate electrocution hazard on a route used by children.' },
  { lang: 'ml', loc: 'Gandhipuram', c: 'Streetlight outage', d: 'Electricity', u: 'High', age: 70, text: 'ഗാന്ധിപുരത്ത് രാത്രി തെരുവുവിളക്കുകൾ കത്തുന്നില്ല, നടക്കാൻ സുരക്ഷിതമല്ല.', en: 'Streetlights in Gandhipuram are not working at night; it is unsafe to walk.', reason: 'Lighting failure creating a safety risk at night.' },
  { lang: 'kn', loc: 'Town Hall', c: 'Sewage overflow', d: 'Sanitation', u: 'High', age: 18, text: 'ಟೌನ್ ಹಾಲ್ ಬಳಿ ಒಳಚರಂಡಿ ನೀರು ರಸ್ತೆಗೆ ಹರಿಯುತ್ತಿದೆ, ವಾಸನೆ ತುಂಬಾ ಇದೆ.', en: 'Sewage water is flowing onto the road near Town Hall and the smell is very bad.', reason: 'Sewage overflow on a public road with health risk.' },
  { lang: 'ur', loc: 'RS Puram', c: 'Chain snatching', d: 'Police', u: 'High', age: 90, text: 'آر ایس پورم میں شام کے وقت زنجیر چھیننے کے واقعات ہو رہے ہیں۔ خواتین خود کو غیر محفوظ محسوس کرتی ہیں۔', en: 'Chain-snatching incidents are happening in RS Puram in the evenings. Women feel unsafe.', reason: 'Repeated crime affecting public safety.' },
]

// ---- seeded RNG -----------------------------------------------------------
let seed = 20261217
const rnd = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296)
const pick = <X,>(xs: readonly X[]) => xs[Math.floor(rnd() * xs.length)]
const jitter = () => (rnd() - 0.5) * 0.008

const NOW = new Date()
NOW.setMinutes(0, 0, 0)
const hoursAgo = (h: number) => new Date(NOW.getTime() - h * 3_600_000).toISOString()

let refN = 0
function refCode() {
  refN++
  const n = (refN * 7919 + 104729) % 1679616 // 36^4
  return `CP-26${n.toString(36).toUpperCase().padStart(4, '0')}`
}

function statusFor(ageH: number, u: Urgency): Status {
  const r = rnd()
  if (ageH < 12) return r < 0.7 ? 'Submitted' : 'Under Review'
  if (ageH < 72) return pick(['Submitted', 'Under Review', 'Assigned', 'In Progress'] as const)
  const resolvedChance = u === 'Low' ? 0.75 : u === 'Critical' ? 0.85 : 0.55
  if (ageH > 240 && r < resolvedChance) return 'Resolved'
  return r < 0.45 ? 'Resolved' : pick(['Under Review', 'Assigned', 'In Progress'] as const)
}

function timelineFor(created: string, status: Status, u: Urgency): { timeline: TimelineEvent[]; resolved_at: string | null } {
  const steps = STATUSES.slice(0, STATUSES.indexOf(status) + 1)
  const start = new Date(created).getTime()
  const speed = u === 'Critical' ? 3 : u === 'High' ? 10 : u === 'Medium' ? 22 : 40 // hours per step
  const notes: Partial<Record<Status, string>> = {
    Submitted: 'Petition received and analysed.',
    'Under Review': 'Officer reviewing AI recommendation.',
    Assigned: 'Assigned to the field team.',
    'In Progress': 'Field team on site.',
    Resolved: 'Work completed and verified.',
  }
  let t = start
  const timeline = steps.map((s, i) => {
    if (i > 0) t = Math.min(NOW.getTime() - 1_800_000, t + speed * 3_600_000 * (0.6 + rnd()))
    return { status: s, at: new Date(t).toISOString(), note: notes[s] }
  })
  return { timeline, resolved_at: status === 'Resolved' ? timeline[timeline.length - 1].at : null }
}

function make(p: { title: string; text: string; summary: string; d: Department; u: Urgency; reason: string; loc: DemoLocation; ageH: number; c: string; lang?: string; en?: string }, id: number): Petition {
  const created_at = hoursAgo(p.ageH)
  let status = statusFor(p.ageH, p.u)
  const { timeline, resolved_at } = timelineFor(created_at, status, p.u)
  if (status === 'Resolved' && p.ageH > 200 && rnd() < 0.4) {
    status = 'Closed'
    timeline.push({ status: 'Closed', at: new Date(Math.min(NOW.getTime() - 600_000, new Date(timeline[timeline.length - 1].at).getTime() + 48 * 3_600_000)).toISOString(), note: 'Closed after the petitioner confirmed the fix.' })
  }
  const evidence: Evidence[] = rnd() < 0.38 ? illustrativeEvidence(p.d, p.c, created_at, 1 + Math.floor(rnd() * 3), id) : []
  return {
    id,
    reference_code: refCode(),
    title: p.title,
    text: p.text,
    language: p.lang ?? 'en',
    translated_text: p.en ?? null,
    category: p.c,
    evidence,
    assignee: ['Assigned', 'In Progress', 'Resolved', 'Closed'].includes(status) ? `${p.d} field team · Zone ${1 + (id % 5)}` : null,
    summary: p.summary,
    department: p.d,
    department_confidence: Math.round((0.72 + rnd() * 0.25) * 100) / 100,
    urgency: p.u,
    urgency_reason: p.reason,
    status,
    latitude: p.loc.lat + jitter(),
    longitude: p.loc.lng + jitter(),
    location_name: p.loc.name,
    location_is_demo: true,
    created_at,
    updated_at: timeline[timeline.length - 1].at,
    resolved_at,
    timeline,
    resolution_note: status === 'Resolved' || status === 'Closed' ? 'Issue fixed by the field team and confirmed with the petitioner.' : null,
    notes: [],
  }
}

function build(): Petition[] {
  const out: Petition[] = []
  let id = 1
  const plainLocs = DEMO_LOCATIONS.filter((l) => !l.name.startsWith('Central'))
  const used = new Set<string>()
  for (let i = 0; i < 196; i++) {
    let t = pick(T)
    let loc = pick(plainLocs)
    // each template+locality pair is used once, so duplicates come only from planted clusters and genuinely similar reports
    for (let k = 0; k < 20 && used.has(t.title + loc.name); k++) { t = pick(T); loc = pick(plainLocs) }
    used.add(t.title + loc.name)
    const short = loc.name.split(',')[0]
    const fill = (s: string) => s.replaceAll('{loc}', short)
    const ageH = Math.floor(rnd() ** 1.35 * 24 * 90) + 1 // skewed towards recent, up to 90 days
    out.push(make({ title: fill(t.title), text: fill(t.text), summary: fill(t.summary), d: t.d, u: t.u, reason: t.reason, loc, ageH, c: t.c }, id++))
  }
  for (const c of CLUSTERS) {
    const loc = DEMO_LOCATIONS.find((l) => l.name === c.loc)!
    c.texts.forEach(([title, text], i) => {
      out.push(make({ title, text, summary: title, d: c.d, u: c.u, reason: c.reason, loc, ageH: c.ages[i], c: c.c }, id++))
    })
  }
  for (const m of MULTILINGUAL) {
    const loc = DEMO_LOCATIONS.find((l) => l.name === m.loc)!
    const summary = m.en.split(/(?<=[.;])\s/)[0].replace(/[.;]$/, '')
    out.push(make({ title: summary, text: m.text, en: m.en, lang: m.lang, summary, d: m.d, u: m.u, reason: m.reason, loc, ageH: m.age, c: m.c }, id++))
  }
  return out.sort((a, b) => b.created_at.localeCompare(a.created_at))
}

export const MOCK_PETITIONS: Petition[] = build()
