
import React, { useState, useEffect } from 'react';
import { LessonContent, AppLanguage } from '../types';
import { UI_TEXT } from '../constants';
import { Send, Volume2, BookCheck, CheckCircle2, Type as TypeIcon, PenTool, Mic2 } from 'lucide-react';
import { speakText } from '../services/geminiService';

interface TaskRunnerProps {
  lesson: LessonContent;
  language: AppLanguage;
  onSubmit: (answer: string) => void;
  isLoading: boolean;
}

const TaskRunner: React.FC<TaskRunnerProps> = ({ lesson, language, onSubmit, isLoading }) => {
  const [answer, setAnswer] = useState('');
  const t = UI_TEXT[language];

  // Vazifa o'zgarganda inputni tozalash
  useEffect(() => {
    setAnswer('');
  }, [lesson]);

  const handleSubmit = () => {
    if (!answer.trim()) return;
    onSubmit(answer);
  };

  const { question, options, audioPrompt, taskType } = lesson.task;

  // Badge va Ikonkani aniqlash
  const getTaskMeta = () => {
    switch(taskType) {
      case 'correction': return { label: 'Tahrirlash', icon: <PenTool size={20} />, color: 'text-amber-600 bg-amber-50 border-amber-100' };
      case 'writing': return { label: 'Yozma ish', icon: <TypeIcon size={20} />, color: 'text-green-600 bg-green-50 border-green-100' };
      case 'speaking': return { label: 'Speaking', icon: <Mic2 size={20} />, color: 'text-pink-600 bg-pink-50 border-pink-100' };
      default: return { label: 'Test (MCQ)', icon: <BookCheck size={20} />, color: 'text-indigo-600 bg-indigo-50 border-indigo-100' };
    }
  };

  const meta = getTaskMeta();

  return (
    <div className="bg-white rounded-[40px] p-6 md:p-10 shadow-2xl border border-gray-100 mt-6 animate-in slide-in-from-bottom-10 duration-700">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center space-x-3">
          <div className={`p-2 rounded-xl ${meta.color.split(' ')[1]}`}>
            {meta.icon}
          </div>
          <h3 className="font-black text-gray-900 text-xl">{meta.label}</h3>
        </div>
        <div className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border ${meta.color}`}>
          {taskType}
        </div>
      </div>

      <div className="bg-slate-50/80 p-8 rounded-[32px] mb-8 border border-gray-100 shadow-inner">
        <p className="text-gray-900 text-2xl font-black leading-tight tracking-tight">{question}</p>
      </div>

      {audioPrompt && (
        <div className="mb-8">
          <button 
            onClick={() => speakText(audioPrompt)}
            className="flex items-center space-x-4 bg-indigo-600 text-white px-10 py-6 rounded-3xl font-black transition hover:bg-indigo-700 hover:scale-[1.02] active:scale-95 w-full justify-center shadow-2xl shadow-indigo-200"
          >
            <Volume2 size={32} />
            <span className="text-xl">Audioni tinglash</span>
          </button>
        </div>
      )}

      {/* Render based on Task Type */}
      <div className="space-y-4 mb-10">
        {taskType === 'mcq' ? (
          <div className="grid grid-cols-1 gap-4">
            {(options || []).map((opt, i) => (
              <button
                key={i}
                onClick={() => setAnswer(opt)}
                className={`group p-6 rounded-3xl border-2 text-left transition-all duration-300 flex items-center space-x-4 ${
                  answer === opt 
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xl translate-x-3' 
                    : 'text-gray-800 bg-white border-gray-100 hover:border-indigo-300 hover:bg-indigo-50/50'
                }`}
              >
                <span className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black text-lg transition-colors ${
                  answer === opt ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                }`}>
                  {String.fromCharCode(65 + i)}
                </span>
                <span className="text-xl font-bold flex-1">{opt}</span>
                {answer === opt && <CheckCircle2 size={28} className="text-white animate-in zoom-in" />}
              </button>
            ))}
          </div>
        ) : (
          <div className="relative group">
            <textarea
              className="w-full bg-gray-50 border-2 border-transparent p-8 rounded-[32px] text-xl font-bold text-gray-900 outline-none focus:border-indigo-600 focus:bg-white transition-all shadow-sm min-h-[160px] resize-none"
              placeholder="Javobingizni shu yerga yozing..."
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
            />
            <div className="absolute bottom-6 right-6 text-gray-400 font-black text-sm">
              {answer.length} belgi
            </div>
          </div>
        )}
      </div>

      <button
        onClick={handleSubmit}
        disabled={!answer.trim() || isLoading}
        className="w-full flex items-center justify-center space-x-4 bg-slate-900 text-white font-black py-6 rounded-[32px] hover:bg-black transition-all disabled:opacity-50 shadow-2xl active:scale-95 active:translate-y-1 group"
      >
        {isLoading ? (
          <div className="animate-spin rounded-full h-8 w-8 border-4 border-white border-t-transparent" />
        ) : (
          <>
            <span className="text-2xl">{t.submit}</span>
            <Send size={28} className="group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
          </>
        )}
      </button>
    </div>
  );
};

export default TaskRunner;
