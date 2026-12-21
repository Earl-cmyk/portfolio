import { useState } from 'react';
import { Mail, Phone, Sun, Moon, MoreHorizontal, ShieldCheck, X, Send, Bot } from 'lucide-react';
import type { ProfileSettings, PublicPage } from '../types.ts';
import { ImageWithFallback } from './ImageWithFallback.tsx';

interface SidebarProps {
  profile: ProfileSettings; activePage: PublicPage;
  onNavigate: (page: PublicPage, anchor?: string) => void;
  onOpenInquiry: (type: 'hire' | 'commission', serviceCategory?: string) => void;
  theme: 'dark' | 'light'; onToggleTheme: () => void;
  isAdminAuthenticated: boolean; onOpenAdmin: () => void;
}

export function Sidebar({ profile, onOpenInquiry, theme, onToggleTheme, isAdminAuthenticated, onOpenAdmin }: SidebarProps) {
  const [moreOpen, setMoreOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState<Array<{ role: 'bot' | 'user'; text: string }>>([
    { role: 'bot', text: `Hello. I am the JALFRIS portfolio assistant. Ask me about ${profile.fullName || 'Earl'}, his skills, projects, experience, or availability.` },
  ]);
  const ask = () => {
    const q = question.trim(); if (!q) return;
    const p = profile;
    const corpus = `${p.fullName} ${p.headline} ${p.bio} ${p.educationInstitution} ${p.educationProgram} ${p.ojtOrganization} ${p.ojtRole} ${p.ojtSummary} ${p.technicalBackground} ${p.roles?.join(' ')}`.toLowerCase();
    const words = q.toLowerCase().split(/\W+/).filter(w => w.length > 3);
    const matched = words.some(w => corpus.includes(w));
    const answer = matched ? `Here is the relevant portfolio information: ${p.headline}. ${p.bio} Education: ${p.educationProgram} at ${p.educationInstitution}. Experience: ${p.ojtRole} at ${p.ojtOrganization}. For more detail, explore the Overview and Technical sections.` : 'I can answer from the published portfolio information, but I could not find a reliable match for that question. Please use the contact details here for anything not listed.';
    setMessages(prev => [...prev, { role: 'user', text: q }, { role: 'bot', text: answer }]); setQuestion('');
  };
  const email = profile.email?.trim(); const phone = profile.phonePublic?.trim();
  return <>
    <aside className="profile-rail">
      <div className="profile-rail-top">
        <div className="rail-photo"><ImageWithFallback src={profile.avatarUrl} alt={profile.fullName || 'Profile photo'} /></div>
        <h2>{profile.fullName || 'EARL JHON D. DIMLA'}</h2>
      </div>
      <div className="rail-contact">
        <span className="rail-label">CONTACT</span>
        {phone && <a href={`tel:${phone}`}><Phone size={15}/><span>{phone}</span></a>}
        {!phone && <p className="text-xs text-zinc-500 flex items-center gap-2"><Phone size={15}/><span>Phone number not published</span></p>}
        {email && <a href={`mailto:${email}`}><Mail size={15}/><span>{email}</span></a>}
        {!email && <p className="text-xs text-zinc-500 flex items-center gap-2"><Mail size={15}/><span>Email not published</span></p>}
      </div>
      <div className="rail-actions">
        <button className="rail-hire" onClick={() => onOpenInquiry('hire')}>HIRE ME <span>↗</span></button>
        <button className="rail-commission" onClick={() => onOpenInquiry('commission')}>COMMISSION ME <span>↗</span></button>
      </div>
      <div className="rail-footer">
        <button onClick={() => setChatOpen(true)} className="rail-chat"><Bot size={17}/> Ask JALFRIS</button>
        <button onClick={onToggleTheme} aria-label="Toggle theme" className="rail-icon">{theme === 'dark' ? <Sun size={17}/> : <Moon size={17}/>}</button>
        <div className="relative"><button onClick={() => setMoreOpen(v => !v)} aria-label="More options" className="rail-icon"><MoreHorizontal size={18}/></button>
          {moreOpen && <div className="rail-menu"><button onClick={() => { setMoreOpen(false); onOpenAdmin(); }}><ShieldCheck size={15}/>{isAdminAuthenticated ? 'Open admin' : 'Admin login'}</button></div>}
        </div>
      </div>
    </aside>
    <button
      type="button"
      className="chat-launcher"
      onClick={() => setChatOpen((open) => !open)}
      aria-label={chatOpen ? 'Close portfolio chat' : 'Open portfolio chat'}
      aria-expanded={chatOpen}
    >
      <Bot size={17} />
      <span>{chatOpen ? 'Close chat' : 'Ask me anything'}</span>
    </button>
    {chatOpen && <div className="chat-panel" role="dialog" aria-label="JALFRIS portfolio assistant"><header><div><Bot size={18}/> JALFRIS Assistant</div><button onClick={() => setChatOpen(false)} aria-label="Close chat"><X size={18}/></button></header><div className="chat-messages">{messages.map((m,i)=><div key={i} className={`chat-message ${m.role}`}>{m.text}</div>)}</div><form onSubmit={e=>{e.preventDefault();ask();}}><input value={question} onChange={e=>setQuestion(e.target.value)} placeholder="Ask about my portfolio..."/><button aria-label="Send question"><Send size={17}/></button></form><small>Answers are limited to information currently available in this portfolio.</small></div>}
  </>;
}
