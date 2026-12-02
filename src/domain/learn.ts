// Lessons and quiz questions. Guideline names and article numbers are real; the products, cases
// and numbers are the app's own.
export interface Lesson { id: string; title: string; minutes: number; sections: { heading: string; paras: string[] }[] }
export interface Question { id: string; lesson: string; q: string; options: string[]; answer: number; why: string }

export const LESSONS: Lesson[] = [
  {
    id: 'L1', title: 'Disproportionality: what a flag means', minutes: 8,
    sections: [
      { heading: 'The two-by-two table', paras: [
        'Disproportionality compares how often an event is reported for one product with how often it is reported for everything else in the database. Count reports: a for the product with the event, b for the product with any other event, c for other products with the event, d for the rest.',
        'The proportional reporting ratio is (a/(a+b)) divided by (c/(c+d)). The reporting odds ratio is (a/b) divided by (c/d), with a 95% confidence interval from the standard error of its logarithm: the square root of 1/a + 1/b + 1/c + 1/d.',
      ] },
      { heading: 'Thresholds are choices', paras: [
        'Two common rules: the Evans criteria flag a pair with at least 3 reports, a PRR of 2 or more and a chi-squared of 4 or more; an ROR rule flags a pair whose lower confidence bound is above 1 with at least 3 reports. GVP Module IX Addendum I treats thresholds as settings to tune: a lower bound above 1 can miss a real reaction, and a higher case count limits false alarms.',
        'A flag is not a signal. It says a pair needs a person to look at the cases.',
      ] },
      { heading: 'What moves the numbers without any risk', paras: [
        'Stimulated reporting after media attention, duplicates of the same patient, reports of the disease being treated (confounding by indication), a crowded comparator (an oral contraceptive in the database raises the background for pulmonary embolism) and the product\'s own known reactions all change a ratio.',
        'Rare and serious events can matter with one or two reports. That is why companies and regulators review designated medical events case by case, whatever the statistics say.',
      ] },
    ],
  },
  {
    id: 'L2', title: 'From flag to decision: signal management', minutes: 9,
    sections: [
      { heading: 'The steps', paras: [
        'GVP Module IX describes signal management as detection, validation, analysis and prioritisation, assessment, and recommendation for action, with each decision recorded and tracked to closure.',
        'Validation asks whether the evidence justifies further analysis: is the event already known and listed, is it more severe or more frequent than listed, is it serious or a designated medical event, is there a temporal pattern, a positive dechallenge or rechallenge, a plausible mechanism? A rejected signal keeps its reason, and the event stays under routine monitoring.',
      ] },
      { heading: 'Priority and assessment', paras: [
        'Priority weighs the impact on patients and public health: seriousness, fatal outcomes, how many people are exposed and who they are. Assessment looks at all the evidence, including the case series (time to onset, dechallenge, confounders, report quality), trial data, literature and mechanism, and ends in an outcome: refuted, an important identified or potential risk, a risk that is not important, or more data needed.',
        'Actions follow from the outcome: a label and CCDS update, an RMP update, additional monitoring, a post-authorisation safety study, and presentation of the signal in the next PBRER (sections 15 and 16).',
      ] },
      { heading: 'The EU since 2025', paras: [
        'Implementing Regulation (EU) 2025/1466 amended Regulation (EU) No 520/2012. Every marketing authorisation holder with an EEA product now monitors EudraVigilance data as one of its sources, the EudraVigilance signal detection pilot has ended, and holders are no longer expected to send validated signals to EMA and national authorities on the standalone signal notification form. Signals run through the holder\'s own process and reach regulators through the PSUR, the RMP or a variation; PRAC assesses signals and recommends action.',
      ] },
    ],
  },
]

export const QUESTIONS: Question[] = [
  { id: 'q1', lesson: 'L1', q: 'A product has 15 reports of an event out of 800; all other products have 120 out of 7,800. What is the PRR, roughly?', options: ['1.2', '2.4', '15', '0.8'], answer: 0, why: '(15/800) / (120/7800) = 0.0188 / 0.0154 ≈ 1.2.' },
  { id: 'q2', lesson: 'L1', q: 'Which pair do the Evans criteria flag?', options: ['a = 3, PRR 2.5, chi-squared 5', 'a = 2, PRR 9, chi-squared 12', 'a = 40, PRR 1.6, chi-squared 30', 'a = 3, PRR 2.5, chi-squared 3'], answer: 0, why: 'At least 3 reports, PRR at least 2 and chi-squared at least 4.' },
  { id: 'q3', lesson: 'L1', q: 'An ROR is 4.9 with a 95% interval of 0.9 to 26. What does the ROR rule say?', options: ['Not flagged: the lower bound is below 1', 'Flagged: the ROR is above 2', 'Flagged: the upper bound is above 1', 'Cannot be computed'], answer: 0, why: 'The rule needs the lower bound above 1. Two reports give a wide interval.' },
  { id: 'q4', lesson: 'L1', q: 'Hair-loss reports jump the month after a viral video, mostly from consumers, many without age or dates, several repeating. What is the most likely explanation?', options: ['Stimulated reporting with duplicates', 'A new adverse reaction', 'Confounding by indication', 'A coding error'], answer: 0, why: 'Media attention raises reporting; duplicates and poor-quality reports inflate the count.' },
  { id: 'q5', lesson: 'L1', q: 'Why review a designated medical event with two reports and no statistical flag?', options: ['Rare serious events can be signals with very few cases', 'Because the PRR is infinite', 'Because consumers reported it', 'It is not needed'], answer: 0, why: 'Disproportionality has little power for rare events; the DME list makes sure they are looked at.' },
  { id: 'q6', lesson: 'L1', q: 'Worsening hand eczema is flagged for a hand-eczema medicine. What is the usual reason not to validate it?', options: ['Confounding by indication', 'It is listed', 'Stimulated reporting', 'It is a designated medical event'], answer: 0, why: 'The disease being treated is reported as an event; it says little about the medicine.' },
  { id: 'q7', lesson: 'L2', q: 'Which step decides whether the evidence justifies further analysis?', options: ['Validation', 'Detection', 'Prioritisation', 'Recommendation'], answer: 0, why: 'Validation checks the evidence before resources go into analysis and assessment.' },
  { id: 'q8', lesson: 'L2', q: 'A flagged event is already in the CCDS warnings, with no change in frequency or severity. What is the decision?', options: ['Not validated: already known and listed, no new aspect', 'Validated: it is flagged', 'Validated: it is serious', 'Refuted'], answer: 0, why: 'A known, listed reaction with no new aspect is not a new signal; routine monitoring continues.' },
  { id: 'q9', lesson: 'L2', q: 'Most myocardial infarction cases have hypertension, smoking or diabetes, and causality is not established. Which outcome fits?', options: ['Important potential risk', 'Important identified risk', 'Refuted', 'Identified risk, not important'], answer: 0, why: 'There is a signal but causality is not shown; confounders keep it potential.' },
  { id: 'q10', lesson: 'L2', q: 'A new important potential risk is confirmed. Which action is always needed?', options: ['Update the RMP', 'Withdraw the product', 'A Dear Healthcare Professional letter', 'Nothing until the next PBRER'], answer: 0, why: 'Important risks are listed in the RMP safety specification, with their pharmacovigilance and minimisation measures.' },
  { id: 'q11', lesson: 'L2', q: 'Since Implementing Regulation (EU) 2025/1466, how does an MAH notify a validated signal to EMA?', options: ['Not on the standalone form: through its own process, the PSUR, the RMP or a variation', 'On the standalone signal notification form within 30 days', 'Only by phone', 'Through EudraVigilance ICSRs'], answer: 0, why: 'EMA\'s Q&A says MAHs are no longer expected to use the standalone signal notification form.' },
  { id: 'q12', lesson: 'L2', q: 'Where does a signal evaluated during the interval appear in the PBRER?', options: ['Sections 15 and 16', 'Section 5', 'Section 9', 'The executive summary only'], answer: 0, why: 'E2C(R2) section 15 gives the signal overview; section 16 the evaluation of signals and risks.' },
]
