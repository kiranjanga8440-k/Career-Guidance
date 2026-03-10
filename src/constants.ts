export interface Question {
  id: string;
  text: string;
  domain: 'analytical' | 'creative' | 'social' | 'technical' | 'administrative' | 'scientific' | 'commerce' | 'humanities';
  educationLevel?: '10th' | 'Intermediate' | 'B.Tech' | 'all';
  options: {
    text: string;
    value: number;
  }[];
}

export const ASSESSMENT_QUESTIONS: Question[] = [
  // General Aptitude
  {
    id: 'gen1',
    text: 'How do you feel about solving complex logical puzzles?',
    domain: 'analytical',
    educationLevel: 'all',
    options: [
      { text: 'I love it!', value: 5 },
      { text: 'It is okay.', value: 3 },
      { text: 'I prefer to avoid it.', value: 1 }
    ]
  },
  {
    id: 'gen2',
    text: 'Do you enjoy creative expression (writing, designing, arts)?',
    domain: 'creative',
    educationLevel: 'all',
    options: [
      { text: 'Yes, very much.', value: 5 },
      { text: 'Occasionally.', value: 3 },
      { text: 'Not really.', value: 1 }
    ]
  },
  // 10th Grade Specific (MPC vs BiPC vs CEC)
  {
    id: 'ten1',
    text: 'How much do you enjoy studying Mathematics and Physics?',
    domain: 'technical',
    educationLevel: '10th',
    options: [
      { text: 'They are my favorite subjects.', value: 5 },
      { text: 'I find them interesting.', value: 3 },
      { text: 'I struggle with them.', value: 1 }
    ]
  },
  {
    id: 'ten2',
    text: 'Are you fascinated by Biology and the study of living organisms?',
    domain: 'scientific',
    educationLevel: '10th',
    options: [
      { text: 'Extremely fascinated.', value: 5 },
      { text: 'Somewhat interested.', value: 3 },
      { text: 'Not my cup of tea.', value: 1 }
    ]
  },
  {
    id: 'ten3',
    text: 'Do you find business, trade, and economics interesting?',
    domain: 'commerce',
    educationLevel: '10th',
    options: [
      { text: 'Yes, very much.', value: 5 },
      { text: 'A little bit.', value: 3 },
      { text: 'No.', value: 1 }
    ]
  },
  // Intermediate Specific (Engineering vs Medical vs CA/Management)
  {
    id: 'int1',
    text: 'Do you enjoy coding or building software applications?',
    domain: 'technical',
    educationLevel: 'Intermediate',
    options: [
      { text: 'Yes, I am already learning.', value: 5 },
      { text: 'I am curious about it.', value: 3 },
      { text: 'No interest.', value: 1 }
    ]
  },
  {
    id: 'int2',
    text: 'Would you like to work in a hospital or healthcare environment?',
    domain: 'scientific',
    educationLevel: 'Intermediate',
    options: [
      { text: 'Definitely.', value: 5 },
      { text: 'Maybe.', value: 3 },
      { text: 'No.', value: 1 }
    ]
  },
  {
    id: 'int3',
    text: 'Do you enjoy analyzing financial statements or market trends?',
    domain: 'commerce',
    educationLevel: 'Intermediate',
    options: [
      { text: 'Yes, I find it exciting.', value: 5 },
      { text: 'Somewhat.', value: 3 },
      { text: 'Not at all.', value: 1 }
    ]
  },
  // B.Tech Specific (Core vs IT vs Management vs Research)
  {
    id: 'bt1',
    text: 'Do you prefer working with hardware and machinery over software?',
    domain: 'technical',
    educationLevel: 'B.Tech',
    options: [
      { text: 'Yes, I love core engineering.', value: 5 },
      { text: 'I like both.', value: 3 },
      { text: 'I prefer software/IT.', value: 1 }
    ]
  },
  {
    id: 'bt2',
    text: 'Are you interested in leading teams and project management?',
    domain: 'administrative',
    educationLevel: 'B.Tech',
    options: [
      { text: 'Yes, I see myself as a leader.', value: 5 },
      { text: 'I can manage if needed.', value: 3 },
      { text: 'I prefer technical tasks.', value: 1 }
    ]
  },
  {
    id: 'bt3',
    text: 'Do you enjoy deep research and innovation in your field?',
    domain: 'analytical',
    educationLevel: 'B.Tech',
    options: [
      { text: 'Yes, I want to innovate.', value: 5 },
      { text: 'I like applying existing tech.', value: 3 },
      { text: 'I prefer routine work.', value: 1 }
    ]
  }
];
