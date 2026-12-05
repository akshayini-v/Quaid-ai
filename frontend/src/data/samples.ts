/** Demo scenarios for the presenter. All companies and contacts are fictional. */
export interface SampleScenario {
  id: string;
  title: string;
  shortLabel: string;
  kind: 'Fake' | 'Legitimate-looking';
  text: string;
}

export const SAMPLE_SCENARIOS: SampleScenario[] = [
  {
    id: 'registration-fee',
    title: 'Fake internship with a registration fee',
    shortLabel: 'Demo 1: Registration fee',
    kind: 'Fake',
    text:
      'Subject: Internship Selected - Data Analyst (Remote)\n\nDear Candidate,\nCongratulations! You are selected for our 3-month remote internship at NovaLeaf Analytics Pvt Ltd. Please pay a one-time registration fee of Rs 1,999 to confirm your seat. The amount is refundable after your first salary.\n\nRegards,\nHR Team',
  },
  {
    id: 'laptop-deposit',
    title: 'Fake work-from-home job with a laptop deposit',
    shortLabel: 'Demo 2: Laptop deposit',
    kind: 'Fake',
    text:
      'Work from home data entry job. Your laptop will be dispatched after a laptop deposit of Rs 12,000. Pay the amount to our UPI ID once you accept this offer.',
  },
  {
    id: 'legit-internship',
    title: 'Legitimate-looking internship with no obvious red flags',
    shortLabel: 'Demo 3: Legit-looking internship',
    kind: 'Legitimate-looking',
    text:
      'Summer Internship 2027 - Software Testing, Stillwater Labs Pvt Ltd. Eligibility: final year B.Tech or MCA students. Selection: online aptitude test, then technical interview. Stipend: Rs 15,000 per month. Apply through the official portal before the deadline. Registration is free.',
  },
];

export const SAMPLE_URL = 'https://amaz0n-careers.in/apply';
