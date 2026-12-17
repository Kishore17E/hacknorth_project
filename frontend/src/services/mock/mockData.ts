/**
 * ⚠️ SAMPLE DATA — FOR UI DEVELOPMENT AND DEMO FALLBACK ONLY.
 *
 * Nothing in this file comes from the backend or from any model. Summaries, departments,
 * urgency reasons and similarity scores were written by hand to exercise the UI.
 * The UI shows a "Sample data" banner whenever this file is in use (VITE_USE_MOCK=true).
 */
import type { Complaint, SimilarComplaint } from '../../types/complaint'

const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString()

type Seed = Omit<Complaint, 'id' | 'created_at' | 'language'> & { h: number }

const seeds: Seed[] = [
  { h: 2, locality: 'Velachery', department: 'Water Supply', urgency: 'critical', status: 'pending',
    summary: 'No water supply on 3rd Main Road for three days.',
    text: 'There has been no water supply in our street (3rd Main Road, Velachery) for three days. Elderly residents are struggling and private tankers are charging very high rates. Please restore supply urgently.',
    urgency_reason: 'Essential service outage for more than 48 hours affecting elderly residents.', department_confidence: 0.94, similar_count: 3 },
  { h: 5, locality: 'Adyar', department: 'Street Lighting', urgency: 'high', status: 'in_review',
    summary: 'Streetlights out on LB Road stretch, safety concern at night.',
    text: 'Five streetlights near the LB Road bus stop in Adyar have not worked for two weeks. Women returning from work feel unsafe and there was a chain-snatching incident last week.',
    urgency_reason: 'Public safety risk; a crime incident is mentioned.', department_confidence: 0.91, similar_count: 2 },
  { h: 7, locality: 'T. Nagar', department: 'Sanitation', urgency: 'medium', status: 'pending',
    summary: 'Garbage not collected near Ranganathan Street for a week.',
    text: 'Garbage bins near Ranganathan Street are overflowing and have not been cleared for a week. The smell is unbearable and stray dogs are scattering waste on the road.',
    urgency_reason: 'Hygiene issue with health risk, no immediate danger reported.', department_confidence: 0.89, similar_count: 2 },
  { h: 9, locality: 'Anna Nagar', department: 'Roads & Transport', urgency: 'high', status: 'in_progress',
    summary: 'Large pothole on 2nd Avenue causing two-wheeler accidents.',
    text: 'A deep pothole has formed on 2nd Avenue, Anna Nagar, near the signal. Two bike riders fell yesterday. It fills with water when it rains and is invisible at night.',
    urgency_reason: 'Accidents already reported; risk of further injury.', department_confidence: 0.87, similar_count: 0 },
  { h: 14, locality: 'Velachery', department: 'Water Supply', urgency: 'high', status: 'pending',
    summary: 'Low water pressure and irregular supply on Taramani Link Road.',
    text: 'Water comes only for 20 minutes in the morning with very low pressure on Taramani Link Road, Velachery. This has been happening for over a week.',
    urgency_reason: 'Recurring disruption of an essential service.', department_confidence: 0.9, similar_count: 3 },
  { h: 20, locality: 'Mylapore', department: 'Drainage', urgency: 'critical', status: 'in_progress',
    summary: 'Sewage overflowing onto road near Kapaleeshwarar temple tank.',
    text: 'Sewage water is overflowing from a manhole near the Kapaleeshwarar temple tank in Mylapore and flowing into homes. Children are falling sick.',
    urgency_reason: 'Sewage entering homes with reported illness — public health hazard.', department_confidence: 0.93, similar_count: 1 },
  { h: 26, locality: 'Tambaram', department: 'Electricity', urgency: 'medium', status: 'resolved',
    summary: 'Frequent power cuts in Tambaram West every evening.',
    text: 'For the past week we have had power cuts every evening between 7 and 9 pm in Tambaram West. Students cannot study for exams.',
    urgency_reason: 'Recurring outage, inconvenience but no safety risk reported.', department_confidence: 0.92, similar_count: 0 },
  { h: 30, locality: 'Adyar', department: 'Street Lighting', urgency: 'medium', status: 'pending',
    summary: 'Streetlight flickering at Gandhi Nagar 4th Cross.',
    text: 'The streetlight at Gandhi Nagar 4th Cross Street in Adyar keeps flickering and switches off after 10 pm.',
    urgency_reason: 'Partial lighting failure; low immediate risk.', department_confidence: 0.88, similar_count: 2 },
  { h: 34, locality: 'T. Nagar', department: 'Sanitation', urgency: 'medium', status: 'in_review',
    summary: 'Overflowing garbage bins outside Pondy Bazaar market.',
    text: 'Bins outside Pondy Bazaar are full every morning and waste spills onto the footpath. Shopkeepers are burning waste which causes smoke.',
    urgency_reason: 'Hygiene and air quality issue in a crowded area.', department_confidence: 0.86, similar_count: 2 },
  { h: 40, locality: 'Velachery', department: 'Water Supply', urgency: 'medium', status: 'in_progress',
    summary: 'Contaminated, muddy water from taps in Vijaya Nagar.',
    text: 'Tap water in Vijaya Nagar, Velachery has been muddy and smells bad since the pipeline work last week.',
    urgency_reason: 'Possible contamination; health risk if consumed.', department_confidence: 0.85, similar_count: 3 },
  { h: 48, locality: 'Porur', department: 'Public Health', urgency: 'high', status: 'pending',
    summary: 'Mosquito breeding in stagnant water; dengue cases in area.',
    text: 'Stagnant water in an empty plot on Kundrathur Main Road, Porur is breeding mosquitoes. Three people in our street have dengue.',
    urgency_reason: 'Disease outbreak indicators (dengue cases) reported.', department_confidence: 0.9, similar_count: 0 },
  { h: 55, locality: 'Anna Nagar', department: 'Sanitation', urgency: 'low', status: 'resolved',
    summary: 'Request for an additional dustbin at Tower Park entrance.',
    text: 'Please place an extra dustbin near the Tower Park entrance in Anna Nagar. Visitors throw plastic on the lawn.',
    urgency_reason: 'Improvement request with no service failure.', department_confidence: 0.82, similar_count: 0 },
  { h: 62, locality: 'Adyar', department: 'Street Lighting', urgency: 'high', status: 'resolved',
    summary: 'Entire street dark on Kasturba Nagar 1st Avenue.',
    text: 'All lights on Kasturba Nagar 1st Avenue, Adyar are off. It is completely dark and unsafe.',
    urgency_reason: 'Complete lighting failure on a residential street.', department_confidence: 0.93, similar_count: 2 },
  { h: 70, locality: 'Guindy', department: 'Roads & Transport', urgency: 'medium', status: 'pending',
    summary: 'Broken footpath tiles near Guindy railway station.',
    text: 'Footpath tiles outside Guindy station are broken and uneven. Pedestrians, especially elderly people, trip often.',
    urgency_reason: 'Pedestrian injury risk, moderate.', department_confidence: 0.84, similar_count: 0 },
  { h: 80, locality: 'Velachery', department: 'Water Supply', urgency: 'low', status: 'resolved',
    summary: 'Leaking water pipe on 100 Feet Road wasting water.',
    text: 'A water pipe has been leaking on 100 Feet Road, Velachery for two days. Clean water is being wasted.',
    urgency_reason: 'Resource wastage, no service outage.', department_confidence: 0.88, similar_count: 3 },
  { h: 96, locality: 'Mylapore', department: 'Drainage', urgency: 'medium', status: 'resolved',
    summary: 'Blocked storm drain on Luz Church Road.',
    text: 'The storm water drain on Luz Church Road is blocked with silt and plastic. Water logs even after light rain.',
    urgency_reason: 'Waterlogging risk during monsoon.', department_confidence: 0.9, similar_count: 1 },
  { h: 110, locality: 'T. Nagar', department: 'Sanitation', urgency: 'medium', status: 'resolved',
    summary: 'Garbage dumped on Usman Road service lane.',
    text: 'Commercial waste is being dumped on the Usman Road service lane in T. Nagar every night.',
    urgency_reason: 'Illegal dumping causing hygiene problems.', department_confidence: 0.87, similar_count: 2 },
  { h: 130, locality: 'Tambaram', department: 'Electricity', urgency: 'critical', status: 'resolved',
    summary: 'Live wire hanging low over Mudichur Road.',
    text: 'An electric wire is hanging very low over Mudichur Road, Tambaram after last night’s storm. Children walk under it to school.',
    urgency_reason: 'Immediate electrocution hazard.', department_confidence: 0.96, similar_count: 0 },
]

export const mockComplaints: Complaint[] = seeds.map(({ h, ...s }, i) => ({
  ...s,
  id: `CP-${String(1048 - i).padStart(4, '0')}`,
  language: 'en',
  created_at: hoursAgo(h),
}))

/**
 * Hand-written sample matches. These scores are NOT model output; they exist so the
 * similar-complaints UI can be built before the backend's duplicate detection is ready.
 */
const sampleMatchIds: Record<string, [string, number][]> = {
  'CP-1048': [['CP-1044', 0.86], ['CP-1039', 0.74], ['CP-1034', 0.61]],
  'CP-1044': [['CP-1048', 0.86], ['CP-1039', 0.7], ['CP-1034', 0.58]],
  'CP-1039': [['CP-1048', 0.74], ['CP-1044', 0.7], ['CP-1034', 0.55]],
  'CP-1034': [['CP-1044', 0.58], ['CP-1048', 0.61], ['CP-1039', 0.55]],
  'CP-1047': [['CP-1036', 0.81], ['CP-1041', 0.72]],
  'CP-1041': [['CP-1047', 0.72], ['CP-1036', 0.66]],
  'CP-1036': [['CP-1047', 0.81], ['CP-1041', 0.66]],
  'CP-1046': [['CP-1040', 0.79], ['CP-1032', 0.68]],
  'CP-1040': [['CP-1046', 0.79], ['CP-1032', 0.7]],
  'CP-1032': [['CP-1040', 0.7], ['CP-1046', 0.68]],
  'CP-1043': [['CP-1033', 0.64]],
  'CP-1033': [['CP-1043', 0.64]],
}

export function sampleSimilarFor(id: string, all: Complaint[]): SimilarComplaint[] {
  return (sampleMatchIds[id] ?? [])
    .flatMap(([mid, similarity]): SimilarComplaint[] => {
      const c = all.find((x) => x.id === mid)
      return c ? [{ id: c.id, summary: c.summary, locality: c.locality, similarity, status: c.status, created_at: c.created_at }] : []
    })
    .sort((a, b) => b.similarity - a.similarity)
}
