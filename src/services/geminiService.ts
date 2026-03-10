import { GoogleGenAI, Type, GenerateContentResponse, ThinkingLevel } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface UserProfile {
  name: string;
  educationLevel: '10th' | 'Intermediate' | 'B.Tech';
  interests: string;
  academicDetails?: {
    marks: string;
    subjects: string;
    achievements?: string;
  };
}

export interface AssessmentResult {
  scores: Record<string, number>;
  answers: Record<string, string | number>;
}

export interface CareerPath {
  title: string;
  description: string;
  educationalStream: string;
  streamCategory: 'Science' | 'Commerce' | 'Arts' | 'Vocational' | 'Other';
  recommended10thMarks: string; // e.g., "85% or above in Science & Math"
  isAlternative?: boolean;
  specificJobs: {
    title: string;
    description: string;
    dayToDay: string[];
    qualifications: string[];
  }[];
  roadmap: {
    stage: string;
    milestones: string[];
    actionableItems: {
      type: 'Course' | 'Certification' | 'Internship' | 'Project' | 'Other';
      title: string;
      description: string;
      platform?: string;
      url?: string;
    }[];
  }[];
  skillsNeeded: string[];
  salaryRange: string;
  marketOutlook: string;
  comparativeAnalysis: string;
  recommendedResources: { title: string; type: string; url?: string }[];
  matchReason: string;
}

export async function analyzeInterests(assessment: AssessmentResult | null, profile: UserProfile): Promise<CareerPath[]> {
  const assessmentData = assessment ? `
    Assessment Scores: ${JSON.stringify(assessment.scores)}
    User Answers: ${JSON.stringify(assessment.answers)}
  ` : "No assessment test was taken. Rely solely on academic performance and interests.";

  const academicData = profile.academicDetails ? `
    Academic Performance (Marks): ${profile.academicDetails.marks}
    Subjects Studied: ${profile.academicDetails.subjects}
    Achievements: ${profile.academicDetails.achievements || 'None'}
  ` : "No specific academic details provided.";

  const prompt = `
    You are a high-end Career Recommendation Engine specialized in the Indian Education System. Analyze the following profile for ${profile.name} (${profile.educationLevel}).
    
    User Interests: ${profile.interests}
    ${academicData}
    ${assessmentData}
    
    ${assessment ? "CRITICAL: The user has completed a detailed aptitude assessment. Provide highly specific, expert-level guidance including a comprehensive roadmap until they secure a job, including specific salary packages (in INR Lakhs Per Annum - LPA) and detailed actionable items." : "Provide a standard career recommendation based on the provided academic details and interests."}

    Recommend:
    - 2 Primary Career Paths that perfectly match their academic background, marks, and interests within the Indian context.
    - 1 Alternative or Related Career Path.
    
    For EACH path (primary and alternative), you MUST provide:
    1. A clear "Educational Stream" (e.g., MPC, BiPC, CEC, HEC for Intermediate, or specific Engineering/Medical/Arts streams for Degree).
    2. The "streamCategory" (Science, Commerce, Arts, Vocational, or Other).
    3. "recommended10thMarks": Specific marks or CGPA recommended in 10th grade (CBSE/ICSE/State Board) to pursue this path successfully.
    4. A detailed list of "Specific Jobs" (description, dayToDay, qualifications).
    5. A "Match Reason" explaining the fit.
    6. A detailed roadmap from ${profile.educationLevel} to employment. Include specific Indian Entrance Exams (like JEE, NEET, EAMCET, CLAT, CAT, GATE, etc.) where applicable. 
    7. For EACH stage in the roadmap, include "actionableItems" (specific online courses, certifications, internships, or projects with titles, descriptions, and suggested platforms like NPTEL, Coursera, Udemy, LinkedIn, etc.).
    8. Comparative analysis vs other choices in the Indian job market.
    9. Realistic salary packages in INR (LPA) for entry, mid, and senior levels.
    10. Set "isAlternative" to true for the alternative paths, and false for primary.
    
    Return the response in JSON format matching the CareerPath interface.
  `;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            description: { type: Type.STRING },
            educationalStream: { type: Type.STRING },
            streamCategory: { type: Type.STRING, enum: ['Science', 'Commerce', 'Arts', 'Vocational', 'Other'] },
            recommended10thMarks: { type: Type.STRING },
            isAlternative: { type: Type.BOOLEAN },
            specificJobs: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                  dayToDay: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING }
                  },
                  qualifications: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING }
                  }
                },
                required: ["title", "description", "dayToDay", "qualifications"]
              }
            },
            roadmap: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  stage: { type: Type.STRING },
                  milestones: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING }
                  },
                  actionableItems: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        type: { type: Type.STRING, enum: ['Course', 'Certification', 'Internship', 'Project', 'Other'] },
                        title: { type: Type.STRING },
                        description: { type: Type.STRING },
                        platform: { type: Type.STRING },
                        url: { type: Type.STRING }
                      },
                      required: ["type", "title", "description"]
                    }
                  }
                },
                required: ["stage", "milestones", "actionableItems"]
              }
            },
            skillsNeeded: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            salaryRange: { type: Type.STRING },
            marketOutlook: { type: Type.STRING },
            comparativeAnalysis: { type: Type.STRING },
            matchReason: { type: Type.STRING },
            recommendedResources: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  type: { type: Type.STRING },
                  url: { type: Type.STRING }
                }
              }
            }
          },
          required: ["title", "description", "educationalStream", "streamCategory", "recommended10thMarks", "isAlternative", "specificJobs", "roadmap", "skillsNeeded", "salaryRange", "marketOutlook", "comparativeAnalysis", "matchReason", "recommendedResources"]
        }
      }
    }
  });

  try {
    return JSON.parse(response.text || "[]");
  } catch (e) {
    console.error("Failed to parse Gemini response", e);
    return [];
  }
}

export async function getQuickMatches(profile: UserProfile): Promise<{ title: string; reason: string }[]> {
  const prompt = `Based on the following profile, suggest 3 potential career titles and a 1-sentence reason for each.
    Name: ${profile.name}
    Education: ${profile.educationLevel}
    Interests: ${profile.interests}
    Academic: ${profile.academicDetails?.subjects} (${profile.academicDetails?.marks})
    
    Return as a JSON array of objects with "title" and "reason" keys.`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            reason: { type: Type.STRING }
          },
          required: ["title", "reason"]
        }
      }
    }
  });

  try {
    return JSON.parse(response.text || "[]");
  } catch (e) {
    return [];
  }
}

export async function getCareerChatResponse(career: string, message: string, history: { role: string, parts: { text: string }[] }[]) {
  const chat = ai.chats.create({
    model: "gemini-3-flash-preview",
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      systemInstruction: `You are an expert career counselor specialized in the Indian education system and job market. You are helping a student interested in becoming a ${career}. Provide practical, encouraging, and detailed advice relevant to Indian students (mentioning specific Indian colleges, entrance exams, and companies where appropriate). Keep responses concise but informative.`,
    }
  });

  const response = await chat.sendMessage({ message });
  return response.text;
}

export async function getLiveMarketTrends(career: string) {
  const prompt = `What are the latest job market trends, top hiring companies in India, and emerging technologies for a career in ${career} in 2025-2026? Provide a summary and key insights specifically for the Indian context.`;
  
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      tools: [{ googleSearch: {} }],
    },
  });

  const text = response.text;
  const sources = response.candidates?.[0]?.groundingMetadata?.groundingChunks?.map(chunk => chunk.web).filter(Boolean) || [];

  return { text, sources };
}
