/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Compass, 
  ChevronRight, 
  ChevronLeft, 
  CheckCircle2, 
  Target, 
  Lightbulb, 
  Users, 
  Cpu, 
  ClipboardList,
  ArrowRight,
  Loader2,
  Sparkles,
  Map,
  BookOpen,
  Briefcase,
  GraduationCap,
  MessageSquare,
  TrendingUp,
  ExternalLink,
  Send,
  Search,
  Globe,
  Info
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { ASSESSMENT_QUESTIONS, Question } from './constants';
import { analyzeInterests, CareerPath, AssessmentResult, getCareerChatResponse, getLiveMarketTrends, UserProfile, getQuickMatches } from './services/geminiService';
import Markdown from 'react-markdown';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

type AppState = 'home' | 'about' | 'services' | 'login' | 'pre-analysis' | 'assessment' | 'analyzing' | 'results';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export default function App() {
  const [state, setState] = useState<AppState>('home');
  const [userProfile, setUserProfile] = useState<UserProfile>({
    name: '',
    educationLevel: '10th',
    interests: '',
    academicDetails: {
      marks: '',
      subjects: '',
      achievements: ''
    }
  });
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [results, setResults] = useState<CareerPath[]>([]);
  const [quickMatches, setQuickMatches] = useState<{ title: string; reason: string }[]>([]);
  const [selectedPath, setSelectedPath] = useState<CareerPath | null>(null);
  const [isQuickAnalyzing, setIsQuickAnalyzing] = useState(false);
  
  // Chat state
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [userInput, setUserInput] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Market trends state
  const [marketTrends, setMarketTrends] = useState<{ text: string; sources: any[] } | null>(null);
  const [isTrendsLoading, setIsTrendsLoading] = useState(false);

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages]);

  const filteredQuestions = ASSESSMENT_QUESTIONS.filter(q => 
    q.educationLevel === 'all' || q.educationLevel === userProfile.educationLevel
  );

  const handleAnswer = (questionId: string, value: number) => {
    setAnswers(prev => ({ ...prev, [questionId]: value }));
    if (currentQuestionIndex < filteredQuestions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    } else {
      handleSubmitAssessment(false);
    }
  };

  const handleQuickAnalysis = async () => {
    setIsQuickAnalyzing(true);
    setState('analyzing');
    const matches = await getQuickMatches(userProfile);
    setQuickMatches(matches);
    setIsQuickAnalyzing(false);
    setState('pre-analysis');
  };

  const calculateScores = () => {
    const scores: Record<string, number> = {
      analytical: 0,
      creative: 0,
      social: 0,
      technical: 0,
      administrative: 0,
      scientific: 0,
      commerce: 0,
      humanities: 0
    };

    filteredQuestions.forEach(q => {
      if (answers[q.id]) {
        scores[q.domain] += answers[q.id];
      }
    });

    return scores;
  };

  const handleSubmitAssessment = async (skipTest: boolean = false) => {
    setState('analyzing');
    let assessmentResult: AssessmentResult | null = null;
    
    if (!skipTest) {
      const scores = calculateScores();
      assessmentResult = {
        scores,
        answers: Object.fromEntries(
          Object.entries(answers).map(([id, val]) => {
            const q = ASSESSMENT_QUESTIONS.find(q => q.id === id);
            const option = q?.options.find(o => o.value === val);
            return [q?.text || id, option?.text || val];
          })
        )
      };
    }

    const careerPaths = await analyzeInterests(assessmentResult, userProfile);
    setResults(careerPaths);
    setState('results');
    if (careerPaths.length > 0) {
      setSelectedPath(careerPaths[0]);
      fetchMarketTrends(careerPaths[0].title);
      setChatMessages([{ role: 'assistant', content: `Hello ${userProfile.name}! I'm your career coach. I see you're interested in becoming a ${careerPaths[0].title}. How can I help you today?` }]);
    }
  };

  const fetchMarketTrends = async (career: string) => {
    setIsTrendsLoading(true);
    try {
      const trends = await getLiveMarketTrends(career);
      setMarketTrends(trends);
    } catch (error) {
      console.error("Failed to fetch trends", error);
    } finally {
      setIsTrendsLoading(false);
    }
  };

  const handleSendMessage = async () => {
    if (!userInput.trim() || !selectedPath) return;

    const newMessage: ChatMessage = { role: 'user', content: userInput };
    setChatMessages(prev => [...prev, newMessage]);
    setUserInput('');
    setIsChatLoading(true);

    try {
      const response = await getCareerChatResponse(selectedPath.title, userInput, []);
      setChatMessages(prev => [...prev, { role: 'assistant', content: response || "I'm sorry, I couldn't process that." }]);
    } catch (error) {
      console.error("Chat error", error);
    } finally {
      setIsChatLoading(false);
    }
  };

  const handlePathChange = (path: CareerPath) => {
    setSelectedPath(path);
    setMarketTrends(null);
    fetchMarketTrends(path.title);
    setChatMessages([{ role: 'assistant', content: `I've switched our focus to ${path.title}. What would you like to know about this path?` }]);
  };

  const Navbar = () => (
    <nav className="fixed top-0 left-0 right-0 bg-white/80 backdrop-blur-md border-b border-slate-100 z-40">
      <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => setState('home')}>
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white">
            <Compass className="w-6 h-6" />
          </div>
          <span className="text-xl font-black tracking-tighter">PathFinder</span>
        </div>
        <div className="hidden md:flex items-center gap-8">
          {['home', 'about', 'services'].map((item) => (
            <button
              key={item}
              onClick={() => setState(item as AppState)}
              className={cn(
                "text-sm font-bold uppercase tracking-widest transition-colors",
                state === item ? "text-indigo-600" : "text-slate-400 hover:text-slate-900"
              )}
            >
              {item}
            </button>
          ))}
          <button
            onClick={() => setState('login')}
            className="px-6 py-2.5 bg-slate-900 text-white rounded-full text-sm font-bold hover:bg-slate-800 transition-all"
          >
            Get Started
          </button>
        </div>
      </div>
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 font-sans selection:bg-indigo-100 pt-20">
      <Navbar />
      <AnimatePresence mode="wait">
        {state === 'home' && (
          <motion.div
            key="home"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="max-w-5xl mx-auto px-6 py-24"
          >
            <div className="text-center space-y-8">
              <h1 className="text-5xl md:text-6xl font-black tracking-tight text-slate-900">
                Design Your <span className="text-indigo-600">Future.</span>
              </h1>
              <p className="text-xl text-slate-500 max-w-2xl mx-auto leading-relaxed font-medium">
                An advanced AI-powered career navigator that bridges the gap between your 10th-grade dreams and professional reality.
              </p>
              <div className="pt-6 flex flex-col sm:flex-row items-center justify-center gap-6">
                <button
                  onClick={() => setState('login')}
                  className="group relative inline-flex items-center gap-3 px-8 py-4 bg-indigo-600 text-white rounded-full font-bold text-lg hover:bg-indigo-700 transition-all hover:scale-105 active:scale-95 shadow-xl shadow-indigo-200"
                >
                  Start Your Journey
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </button>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-10 pt-24">
                {[
                  { icon: Target, title: "Pro Assessment", desc: "Deep psychological and skill-based analysis using Gemini 3.1 Pro." },
                  { icon: Globe, title: "Live Market Data", desc: "Real-time job trends and hiring insights from Google Search." },
                  { icon: MessageSquare, title: "AI Career Coach", desc: "24/7 personalized guidance for every step of your roadmap." }
                ].map((feature, i) => (
                  <div key={i} className="p-8 bg-white rounded-[2.5rem] border border-slate-100 shadow-sm text-left">
                    <div className="w-14 h-14 bg-indigo-50 rounded-2xl flex items-center justify-center mb-6">
                      <feature.icon className="w-7 h-7 text-indigo-600" />
                    </div>
                    <h3 className="text-xl font-bold mb-3">{feature.title}</h3>
                    <p className="text-slate-500 leading-relaxed">{feature.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {state === 'about' && (
          <motion.div
            key="about"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="max-w-4xl mx-auto px-6 py-24 space-y-16"
          >
            <div className="text-center space-y-6">
              <h2 className="text-5xl font-black">About <span className="text-indigo-600">PathFinder</span></h2>
              <p className="text-xl text-slate-500 leading-relaxed">
                We are a team of educators and AI engineers dedicated to solving the career confusion crisis. 
                Our platform uses state-of-the-art Large Language Models to provide the kind of guidance 
                previously only available to those with expensive private consultants.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
              <div className="bg-white p-10 rounded-[2.5rem] shadow-xl shadow-slate-200/40 border border-slate-100">
                <h3 className="text-2xl font-bold mb-4">Our Mission</h3>
                <p className="text-slate-500 leading-relaxed">
                  To democratize career guidance and ensure every student, regardless of their background, 
                  has a clear, actionable roadmap to professional success.
                </p>
              </div>
              <div className="bg-white p-10 rounded-[2.5rem] shadow-xl shadow-slate-200/40 border border-slate-100">
                <h3 className="text-2xl font-bold mb-4">Our Technology</h3>
                <p className="text-slate-500 leading-relaxed">
                  By leveraging Gemini 3.1 Pro and real-time search grounding, we provide insights that are 
                  not just theoretical, but grounded in current market realities.
                </p>
              </div>
            </div>
          </motion.div>
        )}

        {state === 'services' && (
          <motion.div
            key="services"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="max-w-5xl mx-auto px-6 py-24"
          >
            <div className="text-center mb-16">
              <h2 className="text-5xl font-black mb-6">Our <span className="text-indigo-600">Services</span></h2>
              <p className="text-xl text-slate-500">Comprehensive support for every stage of your academic life.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {[
                { title: "After 10th Guidance", desc: "MPC, BiPC, CEC, or MEC? We help you choose the right stream based on your long-term goals.", icon: BookOpen },
                { title: "Intermediate Roadmap", desc: "Engineering, Medical, Law, or CA? Get a detailed plan for competitive exams and college admissions.", icon: GraduationCap },
                { title: "B.Tech Specialization", desc: "CSE, ECE, or Mechanical? We guide you on specializations, internships, and placement strategies.", icon: Cpu },
                { title: "Career Transition", desc: "Looking to switch fields? Our AI analyzes your transferable skills and suggests the best pivot.", icon: TrendingUp }
              ].map((service, i) => (
                <div key={i} className="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-sm flex gap-6 items-start">
                  <div className="w-14 h-14 bg-indigo-50 rounded-2xl flex items-center justify-center shrink-0">
                    <service.icon className="w-7 h-7 text-indigo-600" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold mb-2">{service.title}</h3>
                    <p className="text-slate-500 leading-relaxed">{service.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {state === 'login' && (
          <motion.div
            key="login"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="max-w-md mx-auto px-6 py-24"
          >
            <div className="bg-white p-10 rounded-[3rem] shadow-2xl shadow-slate-200/50 border border-slate-100 space-y-8">
              <div className="text-center">
                <h2 className="text-3xl font-black">Tell us about <span className="text-indigo-600">You</span></h2>
                <p className="text-slate-400 mt-2 font-medium">Help us personalize your roadmap.</p>
              </div>
              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-xs font-black uppercase tracking-widest text-slate-400 ml-1">Full Name</label>
                  <input 
                    type="text" 
                    value={userProfile.name}
                    onChange={(e) => setUserProfile(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="Enter your name"
                    className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:outline-none focus:border-indigo-500 transition-all font-bold"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black uppercase tracking-widest text-slate-400 ml-1">Current Education</label>
                  <select 
                    value={userProfile.educationLevel}
                    onChange={(e) => setUserProfile(prev => ({ ...prev, educationLevel: e.target.value as any }))}
                    className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:outline-none focus:border-indigo-500 transition-all font-bold appearance-none"
                  >
                    <option value="10th">10th Class (SSC/CBSE/ICSE)</option>
                    <option value="Intermediate">Intermediate / 12th (HSC)</option>
                    <option value="B.Tech">Degree / B.Tech / BE</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black uppercase tracking-widest text-slate-400 ml-1">Interests / Hobbies</label>
                  <textarea 
                    value={userProfile.interests}
                    onChange={(e) => setUserProfile(prev => ({ ...prev, interests: e.target.value }))}
                    placeholder="e.g. Coding, Drawing, Solving Math, Helping people..."
                    className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:outline-none focus:border-indigo-500 transition-all font-bold min-h-[80px]"
                  />
                </div>

                <div className="pt-4 border-t border-slate-100 space-y-6">
                  <h3 className="text-sm font-black uppercase tracking-widest text-indigo-600">Academic Details</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-xs font-black uppercase tracking-widest text-slate-400 ml-1">Marks / GPA</label>
                      <input 
                        type="text" 
                        value={userProfile.academicDetails?.marks}
                        onChange={(e) => setUserProfile(prev => ({ ...prev, academicDetails: { ...prev.academicDetails!, marks: e.target.value } }))}
                        placeholder="e.g. 95% or 9.8 GPA"
                        className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:outline-none focus:border-indigo-500 transition-all font-bold"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-black uppercase tracking-widest text-slate-400 ml-1">Key Subjects</label>
                      <input 
                        type="text" 
                        value={userProfile.academicDetails?.subjects}
                        onChange={(e) => setUserProfile(prev => ({ ...prev, academicDetails: { ...prev.academicDetails!, subjects: e.target.value } }))}
                        placeholder="e.g. Math, Physics, CS"
                        className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:outline-none focus:border-indigo-500 transition-all font-bold"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-black uppercase tracking-widest text-slate-400 ml-1">Achievements (Optional)</label>
                    <input 
                      type="text" 
                      value={userProfile.academicDetails?.achievements}
                      onChange={(e) => setUserProfile(prev => ({ ...prev, academicDetails: { ...prev.academicDetails!, achievements: e.target.value } }))}
                      placeholder="e.g. Olympiad Winner, Sports Captain"
                      className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:outline-none focus:border-indigo-500 transition-all font-bold"
                    />
                  </div>
                </div>

                <div className="space-y-4 pt-4">
                  <button
                    disabled={!userProfile.name || !userProfile.interests || !userProfile.academicDetails?.marks}
                    onClick={handleQuickAnalysis}
                    className="w-full py-5 bg-indigo-600 text-white rounded-full font-black text-lg hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100 disabled:opacity-50"
                  >
                    Analyze My Profile
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {state === 'pre-analysis' && (
          <motion.div
            key="pre-analysis"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-5xl mx-auto px-6 py-16"
          >
            <div className="text-center mb-12">
              <span className="px-4 py-1.5 bg-indigo-50 text-indigo-600 rounded-full text-xs font-black uppercase tracking-widest">Initial Career Horizons</span>
              <h2 className="text-4xl md:text-5xl font-black mt-6 tracking-tight uppercase">
                Potential <span className="text-indigo-600">Paths</span>
              </h2>
              <p className="text-slate-500 mt-4 text-lg font-medium max-w-2xl mx-auto">Based on your interests and academic background, here are some initial directions for your future.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
              {quickMatches.map((match, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className="p-8 bg-white rounded-[2.5rem] shadow-xl shadow-slate-200/40 border border-slate-100 hover:border-indigo-200 transition-all group"
                >
                  <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600 mb-6 group-hover:bg-indigo-600 group-hover:text-white transition-all">
                    <Target className="w-6 h-6" />
                  </div>
                  <h3 className="text-2xl font-black mb-4">{match.title}</h3>
                  <p className="text-slate-500 font-medium leading-relaxed">{match.reason}</p>
                </motion.div>
              ))}
            </div>

            <div className="bg-slate-900 rounded-[3rem] p-12 text-white relative overflow-hidden">
              <div className="absolute top-0 right-0 p-12 opacity-10 pointer-events-none">
                <Sparkles className="w-64 h-64" />
              </div>
              <div className="relative z-10 max-w-2xl">
                <h3 className="text-4xl font-black mb-6">Unlock Your Strategic Roadmap</h3>
                <p className="text-slate-400 text-lg mb-10 font-medium">
                  To provide appropriate guidance until you secure a job—including specific salary packages, 
                  detailed milestones, and actionable resources—we recommend taking our expert aptitude assignment.
                </p>
                <div className="flex flex-col sm:flex-row gap-4">
                  <button
                    onClick={() => setState('assessment')}
                    className="px-10 py-5 bg-indigo-600 text-white rounded-full font-black text-lg hover:bg-indigo-700 transition-all shadow-2xl shadow-indigo-500/20 flex items-center justify-center gap-3"
                  >
                    Take Detailed Assignment <ArrowRight className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => handleSubmitAssessment(true)}
                    className="px-10 py-5 bg-white/10 backdrop-blur-md text-white rounded-full font-black text-lg hover:bg-white/20 transition-all border border-white/10"
                  >
                    Skip & Get Standard Roadmap
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {state === 'assessment' && (
          <motion.div
            key="assessment"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="max-w-3xl mx-auto px-6 py-12"
          >
            <div className="mb-16">
              <div className="flex justify-between items-end mb-6">
                <div>
                  <span className="text-sm font-bold uppercase tracking-[0.2em] text-indigo-600">Education: {userProfile.educationLevel}</span>
                  <h2 className="text-4xl font-black mt-2">Aptitude Profile</h2>
                </div>
                <div className="text-right">
                  <span className="text-3xl font-mono font-black text-slate-200">
                    {Math.round(((currentQuestionIndex + 1) / filteredQuestions.length) * 100)}%
                  </span>
                </div>
              </div>
              <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                <motion.div 
                  className="h-full bg-indigo-600 shadow-[0_0_15px_rgba(79,70,229,0.4)]"
                  initial={{ width: 0 }}
                  animate={{ width: `${((currentQuestionIndex + 1) / filteredQuestions.length) * 100}%` }}
                />
              </div>
            </div>

            <div className="bg-white p-10 rounded-[2.5rem] shadow-xl shadow-slate-200/40 border border-slate-100">
              <h3 className="text-2xl font-bold mb-10 leading-tight">
                {filteredQuestions[currentQuestionIndex].text}
              </h3>
              <div className="space-y-4">
                {filteredQuestions[currentQuestionIndex].options.map((option, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleAnswer(filteredQuestions[currentQuestionIndex].id, option.value)}
                    className={cn(
                      "w-full p-6 text-left rounded-2xl border-2 transition-all flex items-center justify-between group relative overflow-hidden",
                      answers[filteredQuestions[currentQuestionIndex].id] === option.value
                        ? "border-indigo-600 bg-indigo-50/30 text-indigo-900"
                        : "border-slate-100 hover:border-indigo-200 hover:bg-slate-50/50"
                    )}
                  >
                    <span className="font-bold text-lg relative z-10">{option.text}</span>
                    <div className={cn(
                      "w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all relative z-10",
                      answers[filteredQuestions[currentQuestionIndex].id] === option.value
                        ? "border-indigo-600 bg-indigo-600"
                        : "border-slate-300 group-hover:border-indigo-400"
                    )}>
                      {answers[filteredQuestions[currentQuestionIndex].id] === option.value && (
                        <CheckCircle2 className="w-4 h-4 text-white" />
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-10 flex justify-between items-center">
              <button
                disabled={currentQuestionIndex === 0}
                onClick={() => setCurrentQuestionIndex(prev => prev - 1)}
                className="flex items-center gap-2 text-slate-400 hover:text-slate-900 disabled:opacity-0 transition-all font-bold"
              >
                <ChevronLeft className="w-6 h-6" />
                Back
              </button>
              
              {currentQuestionIndex === filteredQuestions.length - 1 && answers[filteredQuestions[currentQuestionIndex].id] ? (
                <button
                  onClick={() => handleSubmitAssessment(false)}
                  className="px-10 py-5 bg-indigo-600 text-white rounded-full font-black text-lg hover:bg-indigo-700 transition-all shadow-2xl shadow-indigo-200 active:scale-95"
                >
                  Generate Advanced Roadmap
                </button>
              ) : (
                <div className="text-slate-300 text-sm font-bold uppercase tracking-widest animate-pulse">
                  Select to proceed
                </div>
              )}
            </div>
          </motion.div>
        )}

        {state === 'analyzing' && (
          <motion.div
            key="analyzing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 flex flex-col items-center justify-center bg-white z-50"
          >
            <div className="relative">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                className="w-40 h-40 border-[6px] border-indigo-50 border-t-indigo-600 rounded-full"
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <Sparkles className="w-12 h-12 text-indigo-600 animate-pulse" />
              </div>
            </div>
            <h2 className="mt-12 text-3xl font-black tracking-tight">
              {isQuickAnalyzing ? "Identifying Quick Matches..." : "AI Career Analysis in Progress..."}
            </h2>
            <p className="text-slate-400 mt-3 font-medium text-lg">
              {isQuickAnalyzing 
                ? `Scanning interests and academic profile for ${userProfile.name}...` 
                : `Optimizing academic performance, interests, and market trends for ${userProfile.name}.`}
            </p>
          </motion.div>
        )}

        {state === 'results' && (
          <motion.div
            key="results"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="max-w-[1400px] mx-auto px-6 py-16"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
              {/* Left Column: Navigation & Chat */}
              <div className="lg:col-span-4 space-y-8">
                <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
                  <h2 className="text-2xl font-black mb-6">Career <span className="text-indigo-600">Matches</span></h2>
                  <div className="space-y-4">
                    <div className="space-y-3">
                      <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Primary Recommendations</h3>
                      {results.filter(p => !p.isAlternative).map((path, idx) => (
                        <button
                          key={idx}
                          onClick={() => handlePathChange(path)}
                          className={cn(
                            "w-full p-4 text-left rounded-xl border transition-all relative group",
                            selectedPath?.title === path.title
                              ? "border-indigo-600 bg-indigo-50/20 shadow-md shadow-indigo-100/50"
                              : "border-transparent bg-slate-50 hover:bg-white hover:border-slate-200"
                          )}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-[9px] font-black uppercase tracking-[0.2em] text-indigo-400">Option 0{idx + 1}</span>
                            {selectedPath?.title === path.title && (
                              <div className="w-1.5 h-1.5 bg-indigo-600 rounded-full animate-pulse" />
                            )}
                          </div>
                          <h3 className="text-base font-bold">{path.title}</h3>
                        </button>
                      ))}
                    </div>

                    {results.some(p => p.isAlternative) && (
                      <div className="space-y-3 pt-4 border-t border-slate-100">
                        <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Alternative & Related</h3>
                        {results.filter(p => p.isAlternative).map((path, idx) => (
                          <button
                            key={idx}
                            onClick={() => handlePathChange(path)}
                            className={cn(
                              "w-full p-4 text-left rounded-xl border transition-all relative group",
                              selectedPath?.title === path.title
                                ? "border-amber-500 bg-amber-50/20 shadow-md shadow-amber-100/50"
                                : "border-transparent bg-slate-50 hover:bg-white hover:border-slate-200"
                            )}
                          >
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-[9px] font-black uppercase tracking-[0.2em] text-amber-500">Related Path</span>
                              {selectedPath?.title === path.title && (
                                <div className="w-1.5 h-1.5 bg-amber-500 rounded-full animate-pulse" />
                              )}
                            </div>
                            <h3 className="text-base font-bold text-slate-700">{path.title}</h3>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* AI Career Coach Chat */}
                <div className="bg-white rounded-3xl shadow-sm flex flex-col h-[600px] overflow-hidden border border-slate-100">
                  <div className="p-5 bg-slate-50/50 border-b border-slate-100 flex items-center gap-3">
                    <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center">
                      <MessageSquare className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h3 className="text-slate-900 font-bold text-sm">Coach for {userProfile.name}</h3>
                      <p className="text-slate-400 text-[10px] uppercase tracking-widest font-black">AI Career Expert</p>
                    </div>
                  </div>
                  
                  <div className="flex-1 overflow-y-auto p-5 space-y-4 custom-scrollbar bg-[#F8FAFC]">
                    {chatMessages.map((msg, i) => (
                      <div key={i} className={cn(
                        "max-w-[85%] p-4 rounded-2xl text-sm leading-relaxed",
                        msg.role === 'user' 
                          ? "bg-indigo-600 text-white ml-auto rounded-tr-none shadow-sm" 
                          : "bg-white text-slate-700 mr-auto rounded-tl-none border border-slate-100 shadow-sm"
                      )}>
                        <Markdown>{msg.content}</Markdown>
                      </div>
                    ))}
                    {isChatLoading && (
                      <div className="bg-white text-slate-400 mr-auto p-4 rounded-2xl rounded-tl-none border border-slate-100 animate-pulse text-xs font-bold">
                        Thinking...
                      </div>
                    )}
                    <div ref={chatEndRef} />
                  </div>

                  <div className="p-4 bg-white border-t border-slate-100">
                    <div className="relative">
                      <input
                        type="text"
                        value={userInput}
                        onChange={(e) => setUserInput(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                        placeholder="Ask about this path..."
                        className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl py-3 pl-4 pr-12 focus:outline-none focus:border-indigo-500 transition-colors text-sm"
                      />
                      <button 
                        onClick={handleSendMessage}
                        disabled={isChatLoading || !userInput.trim()}
                        className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-indigo-600 text-white rounded-lg flex items-center justify-center hover:bg-indigo-500 transition-colors disabled:opacity-50"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Roadmap & Trends */}
              <div className="lg:col-span-8 space-y-10">
                {selectedPath && (
                  <motion.div
                    key={selectedPath.title}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-10"
                  >
                    {/* Header Card */}
                    <div className="bg-white rounded-3xl p-8 md:p-12 shadow-sm border border-slate-100">
                      <div className="flex flex-col md:flex-row justify-between items-start gap-8 mb-10">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-4">
                            <span className="px-4 py-1.5 bg-indigo-50 text-indigo-600 rounded-full text-[10px] font-black uppercase tracking-widest">Recommended Path</span>
                            <div className="flex items-center gap-1 text-amber-500">
                              {[1,2,3,4,5].map(i => <Sparkles key={i} className="w-3 h-3 fill-current" />)}
                            </div>
                          </div>
                          <h2 className="text-4xl font-black mb-6 tracking-tight text-slate-900">{selectedPath.title}</h2>
                          <p className="text-slate-500 text-lg leading-relaxed font-medium">{selectedPath.description}</p>
                        </div>
                        <div className="shrink-0 space-y-4">
                          <div className="bg-slate-900 p-8 rounded-[2rem] text-white shadow-2xl shadow-indigo-100">
                            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 block mb-2">Potential Earnings</span>
                            <span className="text-3xl font-black">{selectedPath.salaryRange}</span>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                        <div className="space-y-6">
                          <h4 className="flex items-center gap-3 font-black text-slate-900 text-lg uppercase tracking-wider">
                            <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600">
                              <Cpu className="w-5 h-5" />
                            </div>
                            Essential Skills
                          </h4>
                          <div className="flex flex-wrap gap-3">
                            {selectedPath.skillsNeeded.map((skill, i) => (
                              <span key={i} className="px-5 py-2.5 bg-slate-50 text-slate-700 rounded-xl text-sm font-bold border border-slate-100 hover:border-indigo-200 transition-colors">
                                {skill}
                              </span>
                            ))}
                          </div>
                        </div>
                        <div className="space-y-6">
                          <h4 className="flex items-center gap-3 font-black text-slate-900 text-lg uppercase tracking-wider">
                            <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600">
                              <Target className="w-5 h-5" />
                            </div>
                            Why this Match?
                          </h4>
                          <p className="text-slate-600 font-medium leading-relaxed italic">"{selectedPath.matchReason}"</p>
                        </div>
                      </div>

                      <div className="mt-12 pt-12 border-t border-slate-100 space-y-12">
                        {/* Academic Stream Section */}
                        <div className="space-y-6">
                          <h4 className="flex items-center gap-3 font-black text-slate-900 text-lg uppercase tracking-wider">
                            <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600">
                              <GraduationCap className="w-5 h-5" />
                            </div>
                            1. Recommended Academic Stream
                          </h4>
                          <div className="p-8 bg-blue-50/30 rounded-3xl border border-blue-100 grid grid-cols-1 md:grid-cols-3 gap-8 items-center">
                            <div className="md:col-span-2">
                              <div className="flex items-center gap-3 mb-3">
                                <span className="px-4 py-1.5 bg-blue-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest">
                                  {selectedPath.streamCategory}
                                </span>
                                <p className="text-blue-900 font-black text-3xl">{selectedPath.educationalStream}</p>
                              </div>
                              <p className="text-blue-600 text-xs font-bold uppercase tracking-[0.2em]">Primary Educational Path after 10th</p>
                            </div>
                            <div className="bg-white/60 backdrop-blur-sm p-5 rounded-2xl border border-blue-100/50 shadow-sm">
                              <span className="text-[9px] font-black uppercase tracking-widest text-blue-400 block mb-2">10th Grade Benchmarks</span>
                              <div className="flex items-start gap-3">
                                <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center shrink-0">
                                  <TrendingUp className="w-4 h-4 text-blue-600" />
                                </div>
                                <p className="text-blue-800 font-bold text-sm leading-relaxed">
                                  {selectedPath.recommended10thMarks}
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Roadmap Section */}
                        <div className="space-y-8">
                          <h4 className="flex items-center gap-3 font-black text-slate-900 text-lg uppercase tracking-wider">
                            <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600">
                              <Map className="w-5 h-5" />
                            </div>
                            2. Strategic Roadmap for {selectedPath.educationalStream}
                          </h4>
                          
                          <div className="relative pl-12 space-y-16 before:content-[''] before:absolute before:left-[19px] before:top-2 before:bottom-2 before:w-[3px] before:bg-slate-100">
                            {selectedPath.roadmap.map((step, i) => (
                              <div key={i} className="relative group">
                                <div className="absolute -left-[45px] top-1 w-10 h-10 rounded-2xl bg-white border-[3px] border-slate-100 group-hover:border-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-all z-10 flex items-center justify-center text-slate-400 font-black text-sm shadow-sm">
                                  {i + 1}
                                </div>
                                <div className="space-y-6">
                                  <div className="flex items-center gap-4">
                                    <h5 className="text-2xl font-black text-slate-900">
                                      {step.stage}
                                    </h5>
                                    <div className="h-[2px] flex-1 bg-slate-50" />
                                  </div>
                                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                    {step.milestones.map((milestone, j) => (
                                      <div key={j} className="flex items-start gap-4 p-6 bg-slate-50/50 rounded-2xl border border-slate-100 hover:border-indigo-100 transition-all">
                                        <div className="mt-1.5 w-2 h-2 rounded-full bg-indigo-400 shrink-0" />
                                        <span className="text-slate-600 font-bold leading-snug">{milestone}</span>
                                      </div>
                                    ))}
                                  </div>

                                  {step.actionableItems && step.actionableItems.length > 0 && (
                                    <div className="mt-6 pt-6 border-t border-slate-50">
                                      <span className="text-[10px] font-black uppercase tracking-widest text-indigo-400 block mb-4">Actionable Steps & Resources</span>
                                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                        {step.actionableItems.map((item, k) => (
                                          <div key={k} className="p-4 bg-indigo-50/30 rounded-2xl border border-indigo-100/50 group/item hover:bg-indigo-50 transition-all">
                                            <div className="flex items-center gap-2 mb-2">
                                              <span className={cn(
                                                "px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-widest",
                                                item.type === 'Course' ? "bg-blue-100 text-blue-600" :
                                                item.type === 'Certification' ? "bg-violet-100 text-violet-600" :
                                                item.type === 'Internship' ? "bg-emerald-100 text-emerald-600" :
                                                item.type === 'Project' ? "bg-amber-100 text-amber-600" :
                                                "bg-slate-100 text-slate-600"
                                              )}>
                                                {item.type}
                                              </span>
                                            </div>
                                            <h6 className="font-bold text-sm text-slate-900 mb-1 group-hover/item:text-indigo-600 transition-colors">{item.title}</h6>
                                            <p className="text-xs text-slate-500 leading-relaxed line-clamp-2 mb-3">{item.description}</p>
                                            {(item.platform || item.url) && (
                                              <div className="flex items-center justify-between mt-auto pt-2 border-t border-indigo-100/30">
                                                <span className="text-[9px] font-bold text-indigo-400 uppercase tracking-wider">{item.platform || 'Resource'}</span>
                                                {item.url && (
                                                  <a 
                                                    href={item.url.startsWith('http') ? item.url : `https://${item.url}`} 
                                                    target="_blank" 
                                                    rel="noopener noreferrer"
                                                    className="text-[9px] font-black text-indigo-600 hover:text-indigo-800 flex items-center gap-1 uppercase tracking-widest"
                                                  >
                                                    Visit <ExternalLink className="w-2 h-2" />
                                                  </a>
                                                )}
                                              </div>
                                            )}
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Job Roles Section */}
                        <div className="space-y-8 pt-6 border-t border-slate-100">
                          <h4 className="flex items-center gap-3 font-black text-slate-900 text-lg uppercase tracking-wider">
                            <div className="w-10 h-10 bg-violet-50 rounded-xl flex items-center justify-center text-violet-600">
                              <Briefcase className="w-5 h-5" />
                            </div>
                            3. Specific Job Roles & Career Outcomes
                          </h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {selectedPath.specificJobs.map((job, i) => (
                              <div key={i} className="p-6 bg-slate-50 rounded-3xl border border-slate-100 space-y-6 hover:bg-white hover:shadow-md transition-all">
                                <div className="flex items-center justify-between">
                                  <h5 className="text-xl font-black text-indigo-600">{job.title}</h5>
                                  <div className="px-3 py-1.5 bg-indigo-50 rounded-lg">
                                    <span className="text-[8px] font-black text-indigo-600 uppercase tracking-widest block">Est. Package</span>
                                    <span className="text-xs font-bold text-indigo-900">{selectedPath.salaryRange}</span>
                                  </div>
                                </div>
                                <p className="text-slate-600 text-sm font-medium leading-relaxed">{job.description}</p>
                                
                                <div className="grid grid-cols-1 gap-6 pt-2">
                                  <div className="space-y-3">
                                    <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
                                      <Target className="w-3 h-3" /> Day-to-Day Tasks
                                    </span>
                                    <ul className="space-y-2">
                                      {job.dayToDay.map((task, j) => (
                                        <li key={j} className="text-xs text-slate-500 flex items-start gap-3">
                                          <div className="w-1 h-1 rounded-full bg-indigo-400 mt-1.5 shrink-0" />
                                          {task}
                                        </li>
                                      ))}
                                    </ul>
                                  </div>
                                  <div className="space-y-3">
                                    <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
                                      <GraduationCap className="w-3 h-3" /> Required Qualifications
                                    </span>
                                    <ul className="space-y-2">
                                      {job.qualifications.map((qual, j) => (
                                        <li key={j} className="text-xs text-slate-500 flex items-start gap-3">
                                          <div className="w-1 h-1 rounded-full bg-emerald-400 mt-1.5 shrink-0" />
                                          {qual}
                                        </li>
                                      ))}
                                    </ul>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Strategic Insight Card */}
                        <div className="bg-amber-50 rounded-3xl p-8 border border-amber-100 shadow-sm">
                          <h4 className="flex items-center gap-3 font-black text-amber-900 text-xl mb-4">
                            <TrendingUp className="w-6 h-6" />
                            Strategic Insight
                          </h4>
                          <p className="text-amber-800 font-medium text-base leading-relaxed italic">
                            "{selectedPath.comparativeAnalysis}"
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Live Market Trends Card */}
                    <div className="bg-white rounded-3xl p-8 md:p-12 shadow-sm border border-slate-100 overflow-hidden relative">
                      <div className="absolute top-0 right-0 p-12 opacity-5 pointer-events-none">
                        <Globe className="w-64 h-64" />
                      </div>
                      <div className="relative z-10">
                        <div className="flex items-center justify-between mb-8">
                          <h4 className="flex items-center gap-3 font-black text-slate-900 text-xl">
                            <Search className="w-6 h-6 text-indigo-600" />
                            Live Market Insights
                          </h4>
                          <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                            <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
                            Real-time Data
                          </div>
                        </div>

                        {isTrendsLoading ? (
                          <div className="space-y-4">
                            <div className="h-4 bg-slate-100 rounded-full w-3/4 animate-pulse" />
                            <div className="h-4 bg-slate-100 rounded-full w-full animate-pulse" />
                            <div className="h-4 bg-slate-100 rounded-full w-5/6 animate-pulse" />
                          </div>
                        ) : marketTrends ? (
                          <div className="space-y-8">
                            <div className="prose prose-slate max-w-none text-slate-600 font-medium leading-relaxed">
                              <Markdown>{marketTrends.text}</Markdown>
                            </div>
                            {marketTrends.sources.length > 0 && (
                              <div className="pt-6 border-t border-slate-100">
                                <h5 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-4">Verified Sources</h5>
                                <div className="flex flex-wrap gap-4">
                                  {marketTrends.sources.slice(0, 3).map((source, i) => (
                                    <a 
                                      key={i} 
                                      href={source.uri} 
                                      target="_blank" 
                                      rel="noopener noreferrer"
                                      className="flex items-center gap-2 px-4 py-2 bg-slate-50 hover:bg-indigo-50 text-slate-500 hover:text-indigo-600 rounded-xl text-xs font-bold transition-all border border-slate-100"
                                    >
                                      <Globe className="w-3 h-3" />
                                      {source.title || 'Market Report'}
                                      <ExternalLink className="w-3 h-3" />
                                    </a>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        ) : (
                          <p className="text-slate-400 font-medium italic">Loading market intelligence...</p>
                        )}
                      </div>
                    </div>

                    {/* Resources Card */}
                    <div className="bg-indigo-600 rounded-[3rem] p-12 shadow-2xl shadow-indigo-200 text-white">
                      <h4 className="flex items-center gap-3 font-black text-2xl mb-10">
                        <BookOpen className="w-7 h-7" />
                        Learning Resources
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {selectedPath.recommendedResources.map((res, i) => (
                          <div key={i} className="bg-white/10 backdrop-blur-md p-6 rounded-3xl border border-white/10 hover:bg-white/20 transition-all group">
                            <span className="text-[10px] font-black uppercase tracking-widest text-indigo-200 block mb-2">{res.type}</span>
                            <h5 className="text-lg font-bold mb-4 line-clamp-2">{res.title}</h5>
                            <button className="flex items-center gap-2 text-sm font-black group-hover:gap-3 transition-all">
                              Explore Resource
                              <ArrowRight className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.1);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 255, 255, 0.2);
        }
      `}</style>
    </div>
  );
}
