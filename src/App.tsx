/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef, FormEvent } from 'react';
import { 
  Activity, AlertTriangle, Award, BookOpen, Brain, Calendar, Check, CheckCircle, 
  ChevronRight, Clock, Compass, Database, FileText, Heart, Home, Info, Layers, 
  Lock, LogOut, MessageSquare, Play, Plus, RefreshCw, Sliders, Sparkles, 
  TrendingUp, User, Users, Video, Volume2, Zap
} from 'lucide-react';
import { 
  AtletaPerfil, DiagnosticoScore, DiarioRegistro, TemporadaEvento, 
  ProtocoloUtilizacao, RelatorioPosEvento, ItemDocumentario, ChatMessage 
} from './types';

export default function App() {
  // Navigation & Role states
  const [currentRole, setCurrentRole] = useState<'atleta' | 'coach' | 'admin'>('atleta');
  const [activeTab, setActiveTab] = useState<string>('dashboard');

  // Interactive Live States synced with Express server
  const [athlete, setAthlete] = useState<AtletaPerfil | null>(null);
  const [scores, setScores] = useState<DiagnosticoScore | null>(null);
  const [journals, setJournals] = useState<DiarioRegistro[]>([]);
  const [events, setEvents] = useState<TemporadaEvento[]>([]);
  const [protocols, setProtocols] = useState<ProtocoloUtilizacao[]>([]);
  const [reports, setReports] = useState<RelatorioPosEvento[]>([]);
  const [documentary, setDocumentary] = useState<ItemDocumentario[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Form Inputs
  const [newJournalInput, setNewJournalInput] = useState({
    energia: 8, confianca: 8, clareza: 8, presenca: 8, motivacao: 8, ansiedade: 3, recuperacao: 8, comoEstouHoje: ''
  });
  const [newDiagnosticRes, setNewDiagnosticRes] = useState<DiagnosticoScore>({
    identidade: 8, flow: 7, presenca: 7, pressao: 7, recuperacao: 6, autoconfianca: 7, clareza: 7, motivacao: 8, ecologia: 8, legado: 9
  });
  const [newReportInput, setNewReportInput] = useState({
    eventoId: '', eventoNome: '', resultado: '', emocoesPre: '', emocoesDurante: '', emocoesPos: '', aprendizados: '', ajustesMindset: ''
  });
  const [newEventInput, setNewEventInput] = useState({
    titulo: '', tipo: 'treino', dataInicio: '', localizacao: '', descricao: ''
  });
  const [newDocInput, setNewDocInput] = useState({
    titulo: '', descricao: '', tipo: 'foto', mediaUrl: '', categoria: 'Geral'
  });

  // AI Chat & Analytics States
  const [chatInput, setChatInput] = useState<string>('');
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [chatLoading, setChatLoading] = useState<boolean>(false);
  const [aiAnalysis, setAiAnalysis] = useState<any>(null);
  const [analyzing, setAnalyzing] = useState<boolean>(false);

  // Guided Protocol Coach Active States
  const [activeProtocol, setActiveProtocol] = useState<'FLOW' | 'PRESENCA' | 'RESET' | null>(null);
  const [protocolStep, setProtocolStep] = useState<number>(0);
  const [protocolTimer, setProtocolTimer] = useState<number>(0);
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(false);
  const [breatherState, setBreatherState] = useState<'inspire' | 'retenha' | 'expire' | 'repouso'>('inspire');
  const [protocolLogForm, setProtocolLogForm] = useState({ focoAntes: 5, focoDepois: 8, impacto: '' });

  // User Session & Supabase integration states
  const [currentUser, setCurrentUser] = useState<{ id: string; email: string; nome: string } | null>(null);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [authEmail, setAuthEmail] = useState<string>('');
  const [authPassword, setAuthPassword] = useState<string>('');
  const [authNome, setAuthNome] = useState<string>('');
  const [authLoading, setAuthLoading] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [supabaseStatus, setSupabaseStatus] = useState<{ active: boolean; url: string | null } | null>(null);

  // Load Database Seeds from Express Server
  const fetchAllData = async (userIdToUse?: string) => {
    const activeUid = userIdToUse || currentUser?.id || 'simulated-medina';
    try {
      setLoading(true);
      const headers = { 
        'Content-Type': 'application/json',
        'x-user-id': activeUid 
      };

      const [resProfile, resDiag, resJournals, resEvents, resProtocols, resReports, resDoc] = await Promise.all([
        fetch('/api/profile', { headers }).then(r => r.json()),
        fetch('/api/diagnostic', { headers }).then(r => r.json()),
        fetch('/api/journal', { headers }).then(r => r.json()),
        fetch('/api/events', { headers }).then(r => r.json()),
        fetch('/api/protocols', { headers }).then(r => r.json()),
        fetch('/api/reports', { headers }).then(r => r.json()),
        fetch('/api/documentary', { headers }).then(r => r.json())
      ]);

      setAthlete(resProfile);
      setScores(resDiag);
      setNewDiagnosticRes(resDiag);
      setJournals(resJournals);
      setEvents(resEvents);
      setProtocols(resProtocols);
      setReports(resReports);
      setDocumentary(resDoc);

      if (resJournals.length > 0) {
        // Run initial silent analysis mapped to this active user
        triggerAiAnalysis(activeUid);
      }
    } catch (err) {
      console.error('Erro de conexão ao servidor O.N.D.A. Core:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const storedUser = localStorage.getItem('onda_user');
    let uid = 'simulated-medina';
    if (storedUser) {
      try {
        const parsed = JSON.parse(storedUser);
        setCurrentUser(parsed);
        uid = parsed.id;
      } catch (e) {
        console.warn('Failed parsing stored user session.');
      }
    }

    // Check Supabase connectivity status
    fetch('/api/auth/config')
      .then(r => r.json())
      .then(cfg => {
        setSupabaseStatus({ active: cfg.supabaseActive, url: cfg.supabaseUrl });
      })
      .catch(e => console.error(e));

    fetchAllData(uid);
  }, []);

  // Back-end Integration API Posters
  const handleSaveProfile = async (updated: AtletaPerfil) => {
    const uid = currentUser?.id || 'simulated-medina';
    const res = await fetch('/api/profile', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'x-user-id': uid
      },
      body: JSON.stringify(updated)
    });
    const data = await res.json();
    setAthlete(data.profile);
    alert('Perfil elite sincronizado com a O.N.D.A. Database!');
  };

  const handleSaveJournal = async () => {
    const uid = currentUser?.id || 'simulated-medina';
    const res = await fetch('/api/journal', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'x-user-id': uid
      },
      body: JSON.stringify(newJournalInput)
    });
    const data = await res.json();
    setJournals([data.registro, ...journals]);
    setNewJournalInput({
      energia: 8, confianca: 8, clareza: 8, presenca: 8, motivacao: 8, ansiedade: 3, recuperacao: 8, comoEstouHoje: ''
    });
    triggerAiAnalysis(uid);
    alert('Logbook diário criptografado com o O.N.D.A. Core!');
  };

  const handleSaveDiagnostic = async () => {
    const uid = currentUser?.id || 'simulated-medina';
    const res = await fetch('/api/diagnostic', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'x-user-id': uid
      },
      body: JSON.stringify(newDiagnosticRes)
    });
    const data = await res.json();
    setScores(data.scores);
    alert('Mapa Neuroemocional regenerado com base nas novas respostas cognitivas.');
  };

  const handleSaveEvent = async () => {
    if (!newEventInput.titulo || !newEventInput.dataInicio) return alert('Por favor, defina o título e a data de início.');
    const uid = currentUser?.id || 'simulated-medina';
    const res = await fetch('/api/events', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'x-user-id': uid
      },
      body: JSON.stringify(newEventInput)
    });
    const data = await res.json();
    setEvents([...events, data.evento]);
    setNewEventInput({ titulo: '', tipo: 'treino', dataInicio: '', localizacao: '', descricao: '' });
  };

  const handleSaveProtocolLog = async () => {
    const uid = currentUser?.id || 'simulated-medina';
    const res = await fetch('/api/protocols', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'x-user-id': uid
      },
      body: JSON.stringify({
        protocoloTipo: activeProtocol,
        duracaoMinutos: Math.ceil(protocolTimer / 60) || 5,
        focoAntes: protocolLogForm.focoAntes,
        focoDepois: protocolLogForm.focoDepois,
        impactoEmocional: protocolLogForm.impacto || 'Otimização bio-fisiológica concluída sob ondas simuladas.'
      })
    });
    const data = await res.json();
    setProtocols([data.uso, ...protocols]);
    resetActiveProtocol();
    alert('Sessão registrada no seu histórico de neuro-otimização.');
  };

  const handleSavePostReport = async () => {
    if (!newReportInput.eventoNome || !newReportInput.resultado) return alert('Defina o evento e o resultado.');
    const uid = currentUser?.id || 'simulated-medina';
    const res = await fetch('/api/reports', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'x-user-id': uid
      },
      body: JSON.stringify(newReportInput)
    });
    const data = await res.json();
    setReports([data.relatorio, ...reports]);
    setNewReportInput({
      eventoId: '', eventoNome: '', resultado: '', emocoesPre: '', emocoesDurante: '', emocoesPos: '', aprendizados: '', ajustesMindset: ''
    });
    alert('Relatório pós-bateria compilado e analisado pela O.N.D.A. AI.');
  };

  const handleSaveDocMedia = async () => {
    if (!newDocInput.titulo || !newDocInput.descricao) return alert('Preencha título e história.');
    const uid = currentUser?.id || 'simulated-medina';
    const res = await fetch('/api/documentary', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'x-user-id': uid
      },
      body: JSON.stringify(newDocInput)
    });
    const data = await res.json();
    setDocumentary([data.item, ...documentary]);
    setNewDocInput({ titulo: '', descricao: '', tipo: 'foto', mediaUrl: '', categoria: 'Geral' });
    alert('Elemento de mídia incorporado ao documentário cronológico.');
  };

  // AI Core Trigger calls
  const triggerAiAnalysis = async (userIdToUse?: string) => {
    const uid = userIdToUse || currentUser?.id || 'simulated-medina';
    try {
      setAnalyzing(true);
      const res = await fetch('/api/ai/analyze', { 
        method: 'POST',
        headers: { 'x-user-id': uid }
      });
      const raw = await res.json();
      setAiAnalysis(raw);
    } catch (e) {
      console.warn('Erro ao obter telemetria avançada da IA.');
    } finally {
      setAnalyzing(false);
    }
  };


  const handleSendChatMessage = async () => {
    if (!chatInput.trim()) return;
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: chatInput,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setChatHistory(prev => [...prev, userMsg]);
    setChatInput('');
    setChatLoading(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: userMsg.text, history: chatHistory })
      });
      const data = await res.json();
      const modelMsg: ChatMessage = {
        id: `m-${Date.now()}`,
        role: 'model',
        text: data.response || 'Reestabelecimento eletrossensorial concluído. Como podemos avançar com o treinamento?',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setChatHistory(prev => [...prev, modelMsg]);
    } catch (err) {
      console.error(err);
    } finally {
      setChatLoading(false);
    }
  };

  // Protocol Breathing Timers
  useEffect(() => {
    let interval: any = null;
    if (isTimerRunning && activeProtocol) {
      interval = setInterval(() => {
        setProtocolTimer(prev => prev + 1);
        
        // Circular breathing pacing generator
        const pace = protocolTimer % 16;
        if (pace < 4) {
          setBreatherState('inspire');
        } else if (pace >= 4 && pace < 8) {
          setBreatherState('retenha');
        } else if (pace >= 8 && pace < 12) {
          setBreatherState('expire');
        } else {
          setBreatherState('repouso');
        }
      }, 1000);
    } else {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning, protocolTimer, activeProtocol]);

  const launchProtocol = (tipo: 'FLOW' | 'PRESENCA' | 'RESET') => {
    setActiveProtocol(tipo);
    setProtocolStep(0);
    setProtocolTimer(0);
    setIsTimerRunning(true);
    setProtocolLogForm({ focoAntes: 5, focoDepois: 8, impacto: '' });
  };

  const resetActiveProtocol = () => {
    setActiveProtocol(null);
    setProtocolStep(0);
    setIsTimerRunning(false);
  };

  // Auth Operations
  const handleAuth = async (e: FormEvent) => {
    e.preventDefault();
    if (!authEmail || !authPassword) {
      setAuthError('E-mail e senha são obrigatórios.');
      return;
    }
    setAuthError(null);
    setAuthLoading(true);
    try {
      const endpoint = authMode === 'login' ? '/api/auth/login' : '/api/auth/signup';
      const body = {
        email: authEmail,
        password: authPassword,
        nome: authNome
      };
      
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || 'Erro ao processar autenticação.');
      }
      
      const userObj = data.user;
      localStorage.setItem('onda_user', JSON.stringify(userObj));
      setCurrentUser(userObj);
      
      // Load user customized datasets
      fetchAllData(userObj.id);
      
      alert(data.message);
    } catch (err: any) {
      setAuthError(err.message || 'Erro de conexão.');
    } finally {
      setAuthLoading(false);
    }
  };
  
  const handleGuestLogin = () => {
    const guest = { id: 'simulated-medina', email: 'guest@medina.com', nome: 'Gabriel Medina (Convidado)' };
    localStorage.setItem('onda_user', JSON.stringify(guest));
    setCurrentUser(guest);
    fetchAllData('simulated-medina');
  };
  
  const handleLogout = () => {
    localStorage.removeItem('onda_user');
    setCurrentUser(null);
    setAthlete(null);
  };

  // Compute calculated metrics
  const defaultScores = scores || { 
    identidade: 8, flow: 6.5, presenca: 5.5, pressao: 7, recuperacao: 4.5, 
    autoconfianca: 6, clareza: 5, motivacao: 9, ecologia: 8.5, legado: 9 
  };
  const overallPerformance = (
    (defaultScores.identidade + defaultScores.flow + defaultScores.presenca + 
    defaultScores.pressao + defaultScores.recuperacao + defaultScores.autoconfianca + 
    defaultScores.clareza + defaultScores.motivacao + defaultScores.ecologia + 
    defaultScores.legado) / 10
  );

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-[#030712] text-[#f3f4f6] flex flex-col justify-between relative overflow-hidden" id="app-auth-root">
        {/* GLOW ATMOSPHERE */}
        <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-blue-900/10 rounded-full blur-[120px] pointer-events-none animate-pulse-glow" />
        <div className="absolute bottom-10 right-1/4 w-[600px] h-[600px] bg-[#0c4a6e]/10 rounded-full blur-[140px] pointer-events-none" />

        <header className="w-full bg-[#0a1426]/80 border-b border-white/5 px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-4" id="onda-auth-header">
          <div className="flex items-center gap-3">
            <div className="relative w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-cyan-400 flex items-center justify-center shadow-lg shadow-blue-500/20">
              <Activity className="w-5 h-5 text-white" />
              <div className="absolute -inset-1 rounded-xl bg-cyan-400/20 blur opacity-40" />
            </div>
            <div>
              <span className="text-xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white via-cyan-200 to-blue-400">O.N.D.A.</span>
              <div className="text-[9px] text-cyan-400 font-mono tracking-widest mt-[-2px]">SISTEMA OPERACIONAL DE PERFORMANCE COGNITIVA</div>
            </div>
          </div>
          
          <div className="flex items-center gap-2 text-xs font-mono">
            {supabaseStatus?.active ? (
              <span className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center gap-1.5 flex-row">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Sincronização Supabase: Conectado
              </span>
            ) : (
              <span className="px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center gap-1.5 flex-row">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                Estágio: Sandbox Local (Pronto para Chaves)
              </span>
            )}
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center p-6 relative z-10 w-full max-w-lg mx-auto">
          <div className="w-full bg-[#090f1d] p-8 rounded-3xl border border-white/10 shadow-2xl relative overflow-hidden space-y-6">
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-full blur-[40px] pointer-events-none" />
            
            <div className="text-center space-y-2">
              <div className="inline-block p-2 rounded-xl bg-blue-500/10 border border-blue-500/10 text-cyan-400 mb-2">
                <Brain className="w-6 h-6 animate-pulse" />
              </div>
              <h2 className="text-xl font-bold text-white tracking-tight">Otimização Neuroemocional de Desempenho Atlético</h2>
              <p className="text-xs text-slate-400 leading-relaxed max-w-xs mx-auto">
                Inicialize seu passaporte de inteligência mental para gerenciar de ponta a ponta a sua temporada com o O.N.D.A. OS.
              </p>
            </div>

            <form onSubmit={handleAuth} className="space-y-4">
              {authError && (
                <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-xs text-red-300 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{authError}</span>
                </div>
              )}

              {authMode === 'signup' && (
                <div className="space-y-1">
                  <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block">Nome do Atleta / Admin</label>
                  <input
                    type="text"
                    value={authNome}
                    onChange={(e) => setAuthNome(e.target.value)}
                    placeholder="ex: Gabriel Medina"
                    className="w-full bg-slate-950 border border-white/5 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500/50 transition"
                    required
                  />
                </div>
              )}

              <div className="space-y-1">
                <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block">Endereço de E-mail</label>
                <input
                  type="email"
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="ex: atleta@onda.com"
                  className="w-full bg-slate-950 border border-white/5 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500/50 transition"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block">Senha Secreta</label>
                <input
                  type="password"
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-slate-950 border border-white/5 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500/50 transition"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-slate-950 font-bold py-3.5 px-4 rounded-xl text-sm transition-all flex items-center justify-center gap-2 shadow-lg shadow-cyan-400/10 cursor-pointer disabled:opacity-50"
              >
                {authLoading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Conectando aos Sistemas...</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4 text-slate-950" />
                    <span>{authMode === 'login' ? 'Entrar em Segurança' : 'Criar Conta de Alta Performance'}</span>
                  </>
                )}
              </button>
            </form>

            <div className="text-center space-y-4">
              <div className="text-xs text-slate-400">
                {authMode === 'login' ? (
                  <span>Ainda não possui login? <button type="button" onClick={() => { setAuthMode('signup'); setAuthError(null); }} className="text-cyan-400 font-bold hover:underline">Cadastrar Atleta</button></span>
                ) : (
                  <span>Já possui passaporte ativo? <button type="button" onClick={() => { setAuthMode('login'); setAuthError(null); }} className="text-cyan-400 font-bold hover:underline">Entrar na Conta</button></span>
                )}
              </div>

              <div className="relative flex py-2 items-center-row">
                <div className="flex-grow border-t border-white/5"></div>
                <span className="flex-shrink mx-4 text-[10px] font-mono text-slate-500 uppercase tracking-widest">Acesso Rápido</span>
                <div className="flex-grow border-t border-white/5"></div>
              </div>

              <button
                type="button"
                onClick={handleGuestLogin}
                className="w-full bg-slate-950 hover:bg-slate-900 border border-white/5 text-slate-300 font-bold py-3 rounded-xl text-xs transition flex items-center justify-center gap-2 cursor-pointer flex-row"
              >
                <User className="w-4 h-4 text-cyan-400" />
                <span>Entrar como Convidado (Modo Demonstração Medina)</span>
              </button>
            </div>
          </div>
        </main>

        <footer className="w-full p-4 border-t border-white/5 text-center text-[10px] text-slate-500 font-mono flex flex-col sm:flex-row items-center justify-between px-8 gap-2 bg-[#050b16]/60">
          <div>O.N.D.A. OS • Plataforma Operacional Premium de Elite Esportiva</div>
          <div className="flex items-center gap-1.5 flex-row">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
            <span>Sistemas Criptografados de Conexão Latência Zero</span>
          </div>
        </footer>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#030712] text-[#f3f4f6]" id="app-root">
      
      {/* GLOW ATMOSPHERE CODES */}
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-blue-900/10 rounded-full blur-[120px] pointer-events-none animate-pulse-glow" />
      <div className="absolute bottom-10 right-1/4 w-[600px] h-[600px] bg-[#0c4a6e]/10 rounded-full blur-[140px] pointer-events-none" />

      {/* HEADER TOP BAR */}
      <header className="sticky top-0 z-30 w-full bg-[#0a1426]/80 backdrop-blur-md border-b border-white/5 px-4 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-4" id="onda-header">
        <div className="flex items-center gap-3">
          <div className="relative w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-cyan-400 flex items-center justify-center shadow-lg shadow-blue-500/20" id="onda-logo-wrap">
            <Activity className="w-5 h-5 text-white" />
            <div className="absolute -inset-1 rounded-xl bg-cyan-400/20 blur opacity-40 animate-pulse" />
          </div>
          <div>
            <span className="text-xl font-bold tracking-tight font-sans bg-clip-text text-transparent bg-gradient-to-r from-white via-cyan-200 to-blue-400">O.N.D.A.</span>
            <div className="text-[9px] text-cyan-400 font-mono tracking-widest mt-[-2px]">PERFORMANCE MENTAL ESCRITÓRIO</div>
          </div>
        </div>

        {/* PROFILE SIMULATOR SWITCHER */}
        <div className="flex items-center gap-2 bg-slate-900/90 p-1 rounded-xl border border-white/5" id="user-role-switcher">
          <button 
            id="role-switch-athlete"
            onClick={() => { setCurrentRole('atleta'); setActiveTab('dashboard'); }} 
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${currentRole === 'atleta' ? 'bg-cyan-500 text-slate-950 font-bold shadow-md shadow-cyan-500/20' : 'text-slate-400 hover:text-white'}`}
          >
            Atleta (Medina)
          </button>
          <button 
            id="role-switch-coach"
            onClick={() => { setCurrentRole('coach'); setActiveTab('coach-suite'); }} 
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${currentRole === 'coach' ? 'bg-indigo-600 text-white font-bold' : 'text-slate-400 hover:text-white'}`}
          >
            Coach O.N.D.A.
          </button>
          <button 
            id="role-switch-admin"
            onClick={() => { setCurrentRole('admin'); setActiveTab('admin-suite'); }} 
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${currentRole === 'admin' ? 'bg-blue-600 text-white font-bold' : 'text-slate-400 hover:text-white'}`}
          >
            Diretoria Master
          </button>
        </div>

        {/* STATUS STICKER */}
        <div className="flex items-center gap-4 text-xs font-mono">
          <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
            <span>NÚCLEO ATIVO UTC-3</span>
          </div>
          <div className="text-slate-400 hidden xl:block">
            Piloto: <strong className="text-slate-200">Gabriel Medina</strong>
          </div>
        </div>
      </header>

      {/* CORE FRAMEWORK WORKSPACE */}
      <div className="max-w-[1600px] mx-auto px-4 lg:px-8 py-6 grid grid-cols-1 lg:grid-cols-12 gap-8" id="onda-workspace">
        
        {/* SIDEBAR NAVIGATION BAR */}
        <aside className="lg:col-span-3 xl:col-span-2 flex flex-col gap-2 bg-[#090f1d] p-4 rounded-2xl border border-white/5" id="onda-sidebar">
          
          <div className="px-3 py-3 rounded-xl bg-white/5 border border-white/5 mb-4 text-xs">
            <div className="text-slate-400 uppercase tracking-wider text-[9px] font-mono">MODO DE ACESSO</div>
            <div className="font-bold text-white mt-1 capitalize">{currentRole === 'atleta' ? 'Atleta Piloto (CT)' : currentRole === 'coach' ? 'Mentor do Altíssimo' : 'Administração Global'}</div>
          </div>

          <nav className="flex flex-col gap-1 text-sm text-slate-300">
            {/* GENERAL APP FLOW MODULE BASICS */}
            <div className="text-[10px] text-slate-500 font-mono tracking-wider px-3 mb-1 uppercase">Módulos do Atleta</div>
            
            <button 
              id="tab-btn-dashboard"
              onClick={() => setActiveTab('dashboard')} 
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-left ${activeTab === 'dashboard' ? 'bg-blue-500/10 text-cyan-400 border-l-2 border-cyan-400 font-bold' : 'hover:bg-white/5'}`}
            >
              <Home className="w-4 h-4" />
              <span>Painel Geral</span>
            </button>

            <button 
              id="tab-btn-perfil"
              onClick={() => setActiveTab('perfil')} 
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-left ${activeTab === 'perfil' ? 'bg-blue-500/10 text-cyan-400 border-l-2 border-cyan-400 font-bold' : 'hover:bg-white/5'}`}
            >
              <User className="w-4 h-4" />
              <span>Perfil do Atleta</span>
            </button>

            <button 
              id="tab-btn-diagnostico"
              onClick={() => setActiveTab('diagnostico')} 
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-left ${activeTab === 'diagnostico' ? 'bg-blue-500/10 text-cyan-400 border-l-2 border-cyan-400 font-bold' : 'hover:bg-white/5'}`}
            >
              <Sliders className="w-4 h-4" />
              <span>Diagnóstico ONDA</span>
            </button>

            <button 
              id="tab-btn-diario"
              onClick={() => setActiveTab('diario')} 
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-left ${activeTab === 'diario' ? 'bg-blue-500/10 text-cyan-400 border-l-2 border-cyan-400 font-bold' : 'hover:bg-white/5'}`}
            >
              <FileText className="w-4 h-4" />
              <span>Diário Emocional</span>
            </button>

            <button 
              id="tab-btn-protocolos"
              onClick={() => setActiveTab('protocolos')} 
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-left ${activeTab === 'protocolos' ? 'bg-blue-500/10 text-cyan-400 border-l-2 border-cyan-400 font-bold' : 'hover:bg-white/5'}`}
            >
              <Brain className="w-4 h-4" />
              <span>Neuro-Protocolos</span>
            </button>

            <button 
              id="tab-btn-temporada"
              onClick={() => setActiveTab('temporada')} 
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-left ${activeTab === 'temporada' ? 'bg-blue-500/10 text-cyan-400 border-l-2 border-cyan-400 font-bold' : 'hover:bg-white/5'}`}
            >
              <Calendar className="w-4 h-4" />
              <span>Calendário & CS</span>
            </button>

            <button 
              id="tab-btn-posevento"
              onClick={() => setActiveTab('posevento')} 
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-left ${activeTab === 'posevento' ? 'bg-blue-500/10 text-cyan-400 border-l-2 border-cyan-400 font-bold' : 'hover:bg-white/5'}`}
            >
              <Award className="w-4 h-4" />
              <span>Relatório pós-bateria</span>
            </button>

            <button 
              id="tab-btn-biblioteca"
              onClick={() => setActiveTab('biblioteca')} 
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-left ${activeTab === 'biblioteca' ? 'bg-blue-500/10 text-cyan-400 border-l-2 border-cyan-400 font-bold' : 'hover:bg-white/5'}`}
            >
              <BookOpen className="w-4 h-4" />
              <span>Central ONDA</span>
            </button>

            <button 
              id="tab-btn-ajuda-ai"
              onClick={() => setActiveTab('onda-ai')} 
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-left ${activeTab === 'onda-ai' ? 'relative bg-gradient-to-r from-cyan-950 to-blue-950 border border-cyan-500/20 text-cyan-300 font-semibold' : 'hover:bg-white/5'}`}
            >
              <Sparkles className="w-4 h-4 text-cyan-400 animate-pulse" />
              <span>Assistente AI</span>
              <span className="absolute right-2 text-[8px] bg-cyan-400 text-slate-900 font-mono font-bold px-1 rounded">PRO</span>
            </button>

            <div className="border-t border-white/5 my-3" />
            <div className="text-[10px] text-slate-500 font-mono tracking-wider px-3 mb-1 uppercase">Suítes O.N.D.A.</div>

            {/* COACH SPECIAL ACCESS MODAL LABS */}
            <button 
              id="tab-btn-coach-suite"
              onClick={() => { setCurrentRole('coach'); setActiveTab('coach-suite'); }} 
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-left ${activeTab === 'coach-suite' ? 'bg-indigo-500/10 text-indigo-400 border-l-2 border-indigo-500 font-bold' : 'hover:bg-white/5'} ${currentRole !== 'coach' && currentRole !== 'admin' ? 'opacity-40 hover:opacity-100' : ''}`}
            >
              <Users className="w-4 h-4" />
              <span>Painel do Mentor</span>
              {currentRole === 'atleta' && <Lock className="w-3 h-3 ml-auto text-slate-500" />}
            </button>

            <button 
              id="tab-btn-admin-suite"
              onClick={() => { setCurrentRole('admin'); setActiveTab('admin-suite'); }} 
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-left ${activeTab === 'admin-suite' ? 'bg-blue-500/10 text-blue-400 border-l-2 border-blue-500 font-bold' : 'hover:bg-white/5'} ${currentRole !== 'admin' ? 'opacity-40 hover:opacity-100' : ''}`}
            >
              <Database className="w-4 h-4" />
              <span>Diretoria Executiva</span>
              {currentRole !== 'admin' && <Lock className="w-3 h-3 ml-auto text-slate-500" />}
            </button>

            <button 
              id="tab-btn-blueprint"
              onClick={() => setActiveTab('blueprint')} 
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-left ${activeTab === 'blueprint' ? 'bg-zinc-800 text-amber-400 border-l-2 border-amber-400 font-bold' : 'hover:bg-white/5'}`}
            >
              <Layers className="w-4 h-4 text-amber-400" />
              <span>Arquitetura & Pitch</span>
              <span className="ml-auto text-[8px] bg-amber-500/20 text-amber-300 px-1 rounded uppercase tracking-wider">DOCS</span>
            </button>

          </nav>

          <div className="mt-auto pt-6 text-[11px] text-slate-500 font-mono space-y-2">
            <div className="p-2.5 bg-white/5 border border-white/5 rounded-xl text-left space-y-1">
              <span className="text-[9px] uppercase tracking-wider block text-slate-400 font-sans">Atleta Conectado:</span>
              <div className="font-bold text-slate-350 truncate">{currentUser?.nome}</div>
              <div className="flex items-center gap-1.5 text-[9px] text-slate-400 mt-1 flex-row">
                <span className={`w-1.5 h-1.5 rounded-full ${supabaseStatus?.active ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'}`} />
                <span>{supabaseStatus?.active ? 'Supabase Ativo' : 'Estrutura Sandbox'}</span>
              </div>
            </div>
            
            <button 
              id="logout-btn"
              onClick={handleLogout}
              className="w-full bg-red-950/40 hover:bg-red-950/80 border border-red-500/10 text-red-400 px-3 py-2 rounded-xl text-[10px] uppercase font-bold tracking-wider flex items-center justify-center gap-2 transition cursor-pointer flex-row"
            >
              <LogOut className="w-3 h-3" />
              <span>Sair do O.N.D.A.</span>
            </button>
            <div className="text-center text-[9px] opacity-40 pt-1">v2.4.0 Engine</div>
          </div>
        </aside>

        {/* WORKSPACE CENTRAL PANELS */}
        <main className="lg:col-span-9 xl:col-span-10 grid grid-cols-1 xl:grid-cols-12 gap-8" id="onda-main-content">
          
          <div className="xl:col-span-12" id="live-tab-host">
            
            {loading && (
              <div className="flex items-center justify-center p-12 bg-slate-900/50 rounded-2xl border border-white/5">
                <div className="flex flex-col items-center gap-3 text-sm text-slate-400">
                  <RefreshCw className="w-6 h-6 animate-spin text-cyan-400" />
                  <span>Sincronizando com o Core Server O.N.D.A...</span>
                </div>
              </div>
            )}

            {!loading && (
              <>
                {/* ========================================================
                    TAB: DASHBOARD
                    ======================================================== */}
                {activeTab === 'dashboard' && (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="dashboard-container">
                    
                    {/* Welcome Banner */}
                    <div className="lg:col-span-12 bg-gradient-to-r from-[#071329] to-[#040914] p-6 rounded-2xl border border-white/5 flex flex-wrap items-center justify-between gap-6" id="dashboard-hero">
                      <div className="space-y-1">
                        <div className="text-xs font-mono text-cyan-400 uppercase tracking-widest font-semibold flex items-center gap-1">
                          <Sparkles className="w-3.5 h-3.5 animate-pulse" /> CAMPANHA RE-ENTRY CT 2026/2027
                        </div>
                        <h2 className="text-2xl font-bold font-sans text-white">
                          Foco Ativo, {athlete ? athlete.nome.split(' ')[0] : 'Gabriel'}
                        </h2>
                        <p className="text-sm text-slate-400 max-w-xl">
                          Sua energia regeneradora está em nível estável. Última calibragem física em Sydney provou que sua integridade motora está intacta.
                        </p>
                      </div>

                      <div className="flex items-center gap-4 bg-slate-900/60 p-3 rounded-xl border border-white/5">
                        <div className="text-right">
                          <div className="text-[10px] text-slate-400 font-mono uppercase">ESTABILIDADE INTEGRAL</div>
                          <div className="text-lg font-bold text-white font-mono">{(overallPerformance * 10).toFixed(0)}%</div>
                        </div>
                        <div className="relative w-12 h-12 flex items-center justify-center">
                          <svg className="absolute inset-0 w-full h-full transform -rotate-90">
                            <circle cx="24" cy="24" r="20" fill="transparent" stroke="rgba(255,255,255,0.05)" strokeWidth="4" />
                            <circle cx="24" cy="24" r="20" fill="transparent" stroke="#06b6d4" strokeWidth="4" 
                              strokeDasharray={`${2 * Math.PI * 20}`} 
                              strokeDashoffset={`${2 * Math.PI * 20 * (1 - overallPerformance / 10)}`} 
                            />
                          </svg>
                          <Activity className="w-5 h-5 text-cyan-400" />
                        </div>
                      </div>
                    </div>

                    {/* Módulos 7, 12, 11: Core Performance Whoop-style Dials */}
                    <div className="lg:col-span-8 space-y-6">
                      <div className="bg-[#090f1d] p-6 rounded-2xl border border-white/5" id="metricas-whoop-cards">
                        <div className="flex items-center justify-between mb-6">
                          <h3 className="text-md font-bold text-white flex items-center gap-2">
                            <TrendingUp className="w-5 h-5 text-cyan-400" /> BIOMETRIA DE PERFORMANCE MENTAL
                          </h3>
                          <span className="text-xs text-slate-500 font-mono">Atualizado hoje via Smart Check-In</span>
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
                          {[
                            { name: 'Flow', val: defaultScores.flow, col: 'stroke-cyan-400', txt: 'text-cyan-400', desc: 'Conexão corporal' },
                            { name: 'Presença', val: defaultScores.presenca, col: 'stroke-teal-400', txt: 'text-teal-400', desc: 'Foco no agora' },
                            { name: 'Recuperação', val: defaultScores.recuperacao, col: 'stroke-emerald-400', txt: 'text-emerald-400', desc: 'Descanso neural' },
                            { name: 'Confiança', val: defaultScores.autoconfianca, col: 'stroke-amber-400', txt: 'text-amber-400', desc: 'Autoconfiança' },
                            { name: 'Controle Pressão', val: defaultScores.pressao, col: 'stroke-purple-400', txt: 'text-purple-400', desc: 'Estresse adapt.' }
                          ].map((dial, i) => (
                            <div key={i} className="bg-slate-950/50 p-4 rounded-xl border border-white/5 flex flex-col items-center text-center">
                              <span className="text-xs font-semibold text-slate-400">{dial.name}</span>
                              
                              <div className="relative w-20 h-20 my-3 flex items-center justify-center">
                                <svg className="absolute inset-0 w-full h-full transform -rotate-90">
                                  <circle cx="40" cy="40" r="32" fill="transparent" stroke="rgba(255,255,255,0.03)" strokeWidth="6" />
                                  <circle cx="40" cy="40" r="32" fill="transparent" strokeWidth="6" className={dial.col}
                                    strokeDasharray={`${2 * Math.PI * 32}`} 
                                    strokeDashoffset={`${2 * Math.PI * 32 * (1 - dial.val / 10)}`}
                                    strokeLinecap="round"
                                  />
                                </svg>
                                <span className={`text-lg font-bold font-mono ${dial.txt}`}>{dial.val.toFixed(1)}</span>
                              </div>

                              <span className="text-[10px] text-slate-500 leading-tight">{dial.desc}</span>
                            </div>
                          ))}
                        </div>

                        {/* Module 12 Custom SVG Charts and Data Correlations */}
                        <div className="mt-8 pt-6 border-t border-white/5 space-y-4">
                          <div>
                            <div className="text-xs text-slate-400 font-mono tracking-wider">MATRIZ DE CORRELAÇÃO DE BATERIAS</div>
                            <p className="text-[11px] text-slate-500 mt-0.5">Sabor de impacto: Desempenho e foco correlacionados com dados ambientais passados.</p>
                          </div>
                          
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="bg-slate-950 p-4 rounded-xl border border-white/5">
                              <div className="flex justify-between text-xs text-slate-300 font-mono mb-2">
                                <span>Índice de Flow Diário (Histórico 5 dias)</span>
                                <span className="text-cyan-400">Pico 92%</span>
                              </div>
                              <div className="h-20 w-full flex items-end gap-1 px-1">
                                {journals.slice().reverse().map((j, i) => (
                                  <div key={i} className="flex-1 flex flex-col items-center gap-1">
                                    <div className="w-full bg-gradient-to-t from-cyan-950 to-cyan-400 rounded-t" style={{ height: `${j.presenca * 10}%` }}></div>
                                    <span className="text-[8px] font-mono text-slate-500">{j.data.substring(5)}</span>
                                  </div>
                                ))}
                              </div>
                            </div>

                            <div className="bg-slate-950 p-4 rounded-xl border border-white/5 space-y-2">
                              <div className="text-xs font-semibold text-slate-300 flex items-center justify-between">
                                  <span>Correlação Emocional</span>
                                  <span className="text-xs text-indigo-400 font-mono">Teahupo\'o Risk</span>
                              </div>
                              <div className="text-xs text-slate-400 leading-relaxed space-y-1.5">
                                <div className="flex justify-between text-[11px]">
                                  <span>Tensão muscular pré-bateria:</span>
                                  <span className="text-rose-400">Forte nos treinos</span>
                                </div>
                                <div className="flex justify-between text-[11px]">
                                  <span>Tempo de Recuperação ativo ONDA:</span>
                                  <span className="text-cyan-400 font-mono">16.4 horas pós-foco</span>
                                </div>
                                <div className="flex justify-between text-[11px]">
                                  <span>Taxa de Presença sob mar de vento:</span>
                                  <span className="text-teal-400">82% ativa</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* AI Instant Diagnostic Alert (Inside Module 6) */}
                      <div className="bg-slate-900/40 p-4 rounded-xl border border-dashed border-cyan-500/20 flex gap-4 items-start">
                        <Sparkles className="w-8 h-8 text-cyan-400 shrink-0" />
                        <div>
                          <div className="text-xs font-mono font-bold text-cyan-300 uppercase">INSIGHT DA INTELIGÊNCIA EM TEMPO REAL:</div>
                          <p className="text-slate-300 text-xs leading-relaxed mt-1">
                            {aiAnalysis ? aiAnalysis.riscoDetectado : "Sua biomarca de confiança sofreu declínio marginal reativo na etapa Gold Coast devido ao excesso de simulações com mar flat. O uso do Protocolo de Flow aumentou o seu foco em 15% na praia do Sydney Pro."}
                          </p>
                          <div className="mt-2 text-[10px] text-slate-400">
                            Protocolo Sugerido: <strong className="text-amber-400 text-xs px-1.5 py-0.5 rounded bg-amber-500/10 border border-amber-500/20">{aiAnalysis ? aiAnalysis.protocoloSugerido : "RESET"}</strong>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Right sidebar info: Today's check-in / Fast action */}
                    <div className="lg:col-span-4 space-y-6">
                      
                      {/* Interactive module 11: Quick Check-in Interface */}
                      <div className="bg-gradient-to-br from-indigo-950/30 to-slate-900 border border-white/5 p-5 rounded-2xl">
                        <div className="flex items-center gap-2 text-indigo-400 text-xs font-mono mb-4">
                          <Clock className="w-4 h-4 animate-pulse" />
                          <span>CHECK-IN INTELIGENTE RÁPIDO</span>
                        </div>
                        <h4 className="text-sm font-bold text-white mb-2">Completou sua meditação tática matinal?</h4>
                        <p className="text-xs text-slate-400 mb-4 leading-relaxed">Deixe o cérebro registrar os batimentos cardíacos simulados na areia.</p>
                        
                        <div className="flex flex-col gap-2">
                          <button 
                            id="check-in-btn-yes"
                            onClick={() => {
                              alert('Ótimo! Sua prontidão cognitiva diária aumentou. Presença calibrada para 9.5.');
                              setScores(prev => prev ? { ...prev, presenca: Math.min(10, prev.presenca + 0.4) } : null);
                            }} 
                            className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl py-2 text-xs transition"
                          >
                            Sim, estou focado no agora
                          </button>
                          <button 
                            id="check-in-btn-no"
                            onClick={() => {
                              alert('Inicie o Protocolo RESET para quebrar o ciclo de cortisol e tédio.');
                              setActiveTab('protocolos');
                              launchProtocol('RESET');
                            }}
                            className="w-full bg-white/5 hover:bg-white/10 text-slate-300 rounded-xl py-2 text-xs transition"
                          >
                            Quero calibrar com Protocolo RESET (8 min)
                          </button>
                        </div>
                      </div>

                      {/* Upcoming Tour Events overview */}
                      <div className="bg-slate-900/80 p-5 rounded-2xl border border-white/5">
                        <div className="flex justify-between items-center mb-4">
                          <h4 className="text-xs font-bold font-mono text-slate-400 uppercase tracking-wider">PRÓXIMAS BATERIAS / TREINOS</h4>
                          <button onClick={() => setActiveTab('temporada')} className="text-xs text-cyan-400 hover:underline">Ver todos</button>
                        </div>
                        <div className="space-y-3">
                          {events.filter(e => e.status === 'agendado').slice(0,3).map((e, index) => (
                            <div key={index} className="p-3 bg-slate-950 rounded-lg border border-white/5 hover:border-cyan-500/20 transition">
                              <div className="text-[10px] uppercase font-mono font-semibold" style={{ color: e.tipo === 'campeonato' ? '#f43f5e' : '#38bdf8' }}>
                                {e.tipo === 'campeonato' ? 'Campeonato Crítico' : 'Sessão Técnica'}
                              </div>
                              <div className="text-xs font-bold text-white mt-1">{e.titulo}</div>
                              <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-1">
                                <Compass className="w-3 h-3" /> {e.localizacao} | {e.dataInicio}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Sponsors / Sponsors overview */}
                      <div className="p-4 bg-slate-950 rounded-xl border border-white/5 text-center">
                        <span className="text-[10px] text-slate-400 font-mono tracking-widest block uppercase">Patrocínios Integrados</span>
                        <div className="flex flex-wrap justify-center items-center gap-4 mt-2 opacity-50 hover:opacity-100 transition">
                          {athlete?.patrocinadores.map((p, i) => (
                            <span key={i} className="text-xs font-mono tracking-tighter text-white font-bold px-2 py-0.5 border border-white/10 bg-slate-900 rounded">{p}</span>
                          )) || <span className="text-slate-500 text-xs">Red Bull, Volcom, Oakley, G-Shock</span>}
                        </div>
                      </div>

                    </div>
                  </div>
                )}


                {/* ========================================================
                    TAB: PERFIL COMPLETO (MÓDULOS 1 & 9)
                    ======================================================== */}
                {activeTab === 'perfil' && athlete && (
                  <div className="space-y-8" id="profile-container">
                    
                    {/* Athlete Premium Biography Card */}
                    <div className="bg-[#090f1d] rounded-2xl border border-white/5 overflow-hidden">
                      <div className="h-32 bg-gradient-to-r from-blue-900 to-cyan-900 relative">
                        <div className="absolute top-4 right-4 bg-slate-950/80 backdrop-blur text-xs font-mono px-3 py-1.5 rounded-full border border-white/10 text-cyan-300">
                          PRO SURFER PILOTO #01
                        </div>
                      </div>

                      <div className="p-6 relative pt-0">
                        <div className="flex flex-col md:flex-row items-start md:items-end gap-4 -mt-12 mb-6">
                          <img 
                            src={athlete.fotoUrl} 
                            alt={athlete.nome} 
                            className="w-24 h-24 rounded-2xl border-4 border-slate-950 object-cover shadow-2xl"
                          />
                          <div className="pb-1">
                            <h3 className="text-xl md:text-2xl font-bold font-sans text-white">{athlete.nome}</h3>
                            <p className="text-sm text-cyan-400 font-mono">{athlete.modalidade}</p>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 border-t border-white/5">
                          <div className="space-y-1 text-slate-300">
                            <h4 className="text-xs uppercase text-slate-500 font-mono">Ranking / Status Ativo</h4>
                            <p className="text-sm font-semibold">{athlete.rankingAtual}</p>
                          </div>
                          <div className="space-y-1 text-slate-300">
                            <h4 className="text-xs uppercase text-slate-500 font-mono">Objetivo Principal</h4>
                            <p className="text-sm font-semibold">{athlete.objetivoPrincipal}</p>
                          </div>
                          <div className="space-y-1 text-slate-300">
                            <h4 className="text-xs uppercase text-slate-500 font-mono">Equipar de Backstage</h4>
                            <p className="text-xs">Coach Mental: {athlete.equipeTecnica.coachMental}</p>
                            <p className="text-xs">Prep. Físico: {athlete.equipeTecnica.preparadorFisico}</p>
                          </div>
                        </div>

                        <div className="mt-6 p-4 bg-slate-950 rounded-xl border border-white/5 grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <span className="text-xs text-amber-400 font-bold block mb-1">Cicatriz Emocional de Monitoramento:</span>
                            <p className="text-xs text-slate-400 leading-relaxed">{athlete.historicoEmocional}</p>
                          </div>
                          <div>
                            <span className="text-xs text-rose-400 font-bold block mb-1">Histórico Clínico e Lesões:</span>
                            <ul className="text-xs text-slate-400 space-y-1">
                              {athlete.historicoLesoes.map((l, i) => (
                                <li key={i} className="flex items-center gap-1">
                                  <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" /> {l}
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Timeline of Career milestones */}
                    <div className="bg-[#090f1d] p-6 rounded-2xl border border-white/5">
                      <h3 className="text-md font-bold text-white mb-6">LINHA DO TEMPO DA CARREIRA ESPORTIVA</h3>
                      <div className="relative border-l-2 border-white/5 ml-4 space-y-8 pl-6">
                        {athlete.linhaDoTempoCarreira.map((item, index) => (
                          <div key={index} className="relative">
                            <div className="absolute -left-[31px] top-1 px-2 py-0.5 text-[9px] font-mono font-bold bg-slate-900 border border-white/10 rounded text-cyan-400">
                              {item.ano}
                            </div>
                            <h4 className="text-sm font-bold text-slate-200">{item.titulo}</h4>
                            <p className="text-xs text-slate-400 mt-1">{item.descricao}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Module 9: Documentary Timeline "A Jornada de Retorno ao CT" */}
                    <div className="bg-[#090f1d] p-6 rounded-2xl border border-white/5 space-y-6">
                      <div className="flex flex-wrap justify-between items-center gap-4">
                        <div>
                          <h3 className="text-md font-bold text-white">DOCUMENTÁRIO DA JORNADA</h3>
                          <p className="text-xs text-slate-400">Construção narrativa tática multiforme do re-ingresso à elite mundial.</p>
                        </div>
                        
                        {(currentRole === 'coach' || currentRole === 'admin') && (
                          <button 
                            id="add-doc-trigger"
                            onClick={() => {
                              const tit = prompt("Título da nova memória:");
                              const desc = prompt("Descrição:");
                              const cat = prompt("Categoria (ex: Recuperação ou Treino):") || "Geral";
                              if (tit && desc) {
                                setNewDocInput({
                                  titulo: tit, descricao: desc, tipo: 'foto', mediaUrl: 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&q=80&w=600', categoria: cat
                                });
                                setTimeout(() => handleSaveDocMedia(), 100);
                              }
                            }} 
                            className="bg-cyan-500 hover:bg-cyan-600 text-slate-950 font-sans font-bold text-xs px-3 py-1.5 rounded-lg flex items-center gap-1.5"
                          >
                            <Plus className="w-3.5 h-3.5" /> Adicionar Registro ao Documentário
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                        {documentary.map((item) => (
                          <div key={item.id} className="bg-slate-950 rounded-xl overflow-hidden border border-white/5 flex flex-col hover:border-cyan-500/20 transition">
                            {item.mediaUrl ? (
                              <img src={item.mediaUrl} alt={item.titulo} className="h-32 w-full object-cover" />
                            ) : (
                              <div className="h-32 w-full bg-[#0a1224] flex items-center justify-center border-b border-white/5 text-slate-600 font-mono text-[10px]">
                                [ DEP. DE ÁUDIO/TEXTO ]
                              </div>
                            )}

                            <div className="p-4 flex-1 flex flex-col justify-between space-y-2">
                              <div>
                                <div className="flex justify-between items-center text-[9px] font-mono font-medium text-cyan-400">
                                  <span>{item.categoria}</span>
                                  <span>{item.data}</span>
                                </div>
                                <h4 className="text-xs font-bold text-white mt-1 leading-snug">{item.titulo}</h4>
                                <p className="text-[11px] text-slate-400 italic line-clamp-3 mt-1 leading-normal">
                                  "{item.descricao}"
                                </p>
                              </div>
                              <div className="pt-2 border-t border-white/5 flex justify-between items-center text-[10px] text-slate-500">
                                <span className="capitalize">{item.tipo}</span>
                                <Check className="w-3 h-3 text-emerald-400" />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                  </div>
                )}


                {/* ========================================================
                    TAB: DIAGNÓSTICO ONDA (MÓDULO 2)
                    ======================================================== */}
                {activeTab === 'diagnostico' && (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8" id="diagnostic-container">
                    
                    {/* Diagnostic form left */}
                    <div className="lg:col-span-7 bg-[#090f1d] p-6 rounded-2xl border border-white/5 space-y-6">
                      <div>
                        <h3 className="text-md font-bold text-white">AVALIAÇÃO COGNITIVA ONDA</h3>
                        <p className="text-xs text-slate-400">
                          Sintonize as escalas de auto-percepção comportamental. Cada dimensão é ajustada por sliders de 0 a 10 e atualiza dinamicamente o Mapa Neuroemocional.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 gap-4">
                        {[
                          { key: 'identidade', name: 'Identidade Competitiva', desc: 'Sua clareza de propósito e autodefinição nas baterias.' },
                          { key: 'flow', name: 'Estado de Flow', desc: 'Fluidez psicomotora extrema e união com a prancha.' },
                          { key: 'presenca', name: 'Foco de Presença', desc: 'Grau de atenção sustentada no instante presente.' },
                          { key: 'pressao', name: 'Gerenciamento de Pressão', desc: 'Resiliência sob mar adverso e placar apertado.' },
                          { key: 'recuperacao', name: 'Recuperação Emocional', desc: 'Velocidade de descompressão pós-erro ou notas de juiz.' },
                          { key: 'autoconfianca', name: 'Autoconfiança Técnica', desc: 'Incorpore a convicção de executar a batida perfeita.' },
                          { key: 'clareza', name: 'Clareza Mental', desc: 'Habilidade de leitura do swell e calmaria tática.' },
                          { key: 'motivacao', name: 'Motivação de Conquista', desc: 'Anseio interno de retomada à elite mundial.' },
                          { key: 'ecologia', name: 'Ecologia de Performance', desc: 'Qualidade do ecossistema familiar e técnico.' },
                          { key: 'legado', name: 'Legado & Inspiração', desc: 'Visão integral sobre a evolução e contribuição pós-surf.' }
                        ].map((dim, i) => (
                          <div key={i} className="p-3 bg-slate-950 rounded-xl border border-white/5 space-y-2">
                            <div className="flex justify-between items-center text-xs">
                              <div>
                                <span className="font-bold text-slate-200">{dim.name}</span>
                                <span className="text-[10px] text-slate-500 block leading-tight mt-0.5">{dim.desc}</span>
                              </div>
                              <span className="text-cyan-400 font-mono font-bold text-sm bg-cyan-950/40 px-2 py-0.5 rounded border border-cyan-500/10">
                                {Number(newDiagnosticRes[dim.key as keyof DiagnosticoScore]).toFixed(1)}
                              </span>
                            </div>
                            <input 
                              type="range" min="0" max="10" step="0.5"
                              value={newDiagnosticRes[dim.key as keyof DiagnosticoScore]}
                              onChange={(e) => {
                                setNewDiagnosticRes({
                                  ...newDiagnosticRes,
                                  [dim.key]: Number(e.target.value)
                                });
                              }}
                              className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                            />
                          </div>
                        ))}
                      </div>

                      <button 
                        id="save-diagnostic-btn"
                        onClick={handleSaveDiagnostic}
                        className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:opacity-90 text-slate-950 font-bold font-sans py-3 rounded-xl text-xs transition"
                      >
                        Recalcular Mapa e Salvar Resultados de Campo
                      </button>
                    </div>

                    {/* Interactive Radar Visualiser custom rendered with clean SVG */}
                    <div className="lg:col-span-5 bg-[#090f1d] p-6 rounded-2xl border border-white/5 flex flex-col justify-between space-y-6">
                      <div>
                        <h3 className="text-md font-bold text-white">MAPA NEUROEMOCIONAL</h3>
                        <p className="text-xs text-slate-400">Radar de adaptividade sob condições críticas.</p>
                      </div>

                      {/* Clean SVG Radar chart */}
                      <div className="flex justify-center items-center py-6">
                        <svg width="300" height="300" viewBox="0 0 300 300" className="w-full max-w-[280px]">
                          {/* Guidelines concentric circles */}
                          {[1, 2, 3, 4, 5].map((circle) => {
                            const radius = circle * 26;
                            return (
                              <circle 
                                key={circle} cx="150" cy="150" r={radius} 
                                fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="1" 
                              />
                            );
                          })}

                          {/* Map dimensions guidelines */}
                          {Object.keys(defaultScores).map((_, index) => {
                            const angle = (index * 2 * Math.PI) / 10;
                            const x2 = 150 + 130 * Math.cos(angle);
                            const y2 = 150 + 130 * Math.sin(angle);
                            return (
                              <line 
                                key={index} x1="150" y1="150" x2={x2} y2={y2} 
                                stroke="rgba(255,255,255,0.06)" strokeWidth="1" 
                              />
                            );
                          })}

                          {/* Radar Solid Polygon Area */}
                          {(() => {
                            const points = Object.keys(defaultScores).map((key, index) => {
                              const scoreVal = defaultScores[key as keyof DiagnosticoScore] || 5;
                              const mappedRadius = (scoreVal / 10) * 130;
                              const angle = (index * 2 * Math.PI) / 10;
                              const x = 150 + mappedRadius * Math.cos(angle);
                              const y = 150 + mappedRadius * Math.sin(angle);
                              return `${x},${y}`;
                            }).join(' ');

                            return (
                              <>
                                <polygon 
                                  points={points} 
                                  fill="rgba(6, 182, 212, 0.25)" 
                                  stroke="#06b6d4" strokeWidth="2.5" 
                                />
                                {/* Add pulsing vertices dots */}
                                {Object.keys(defaultScores).map((key, index) => {
                                  const scoreVal = defaultScores[key as keyof DiagnosticoScore] || 5;
                                  const mappedRadius = (scoreVal / 10) * 130;
                                  const angle = (index * 2 * Math.PI) / 10;
                                  const x = 150 + mappedRadius * Math.cos(angle);
                                  const y = 150 + mappedRadius * Math.sin(angle);
                                  return (
                                    <circle 
                                      key={index} cx={x} cy={y} r="4" 
                                      className="fill-cyan-400 stroke-slate-900 stroke-2" 
                                    />
                                  );
                                })}
                              </>
                            );
                          })()}

                          {/* Text indicators mapping label coordinates */}
                          {(() => {
                            const dims = ['Ident.', 'Flow', 'Pres.', 'Press.', 'Recup.', 'Autoc.', 'Clar.', 'Motiv.', 'Ecol.', 'Legacy'];
                            return dims.map((lbl, index) => {
                              const angle = (index * 2 * Math.PI) / 10;
                              const textRadius = 142;
                              const x = 150 + textRadius * Math.cos(angle);
                              const y = 150 + textRadius * Math.sin(angle);
                              return (
                                <text 
                                  key={index} x={x} y={y + 3} 
                                  fontSize="9" fill="#94a3b8" 
                                  textAnchor="middle" fontFamily="monospace"
                                >
                                  {lbl}
                                </text>
                              );
                            });
                          })()}
                        </svg>
                      </div>

                      <div className="bg-slate-950 p-4 rounded-xl border border-white/5 space-y-3 text-xs">
                        <div className="font-bold text-slate-300">Resumo de Vulnerabilidade Cognitiva:</div>
                        <div className="leading-relaxed text-slate-400">
                          A área de <strong className="text-rose-400">Recuperação Emocional ({defaultScores.recuperacao.toFixed(1)})</strong> e <strong className="text-amber-400">Clareza Mental ({defaultScores.clareza.toFixed(1)})</strong> são as vertentes de atenuação atual. O mestre coach recomenda manter ciclos táticos repetidos no Diário todos os dias.
                        </div>
                      </div>

                    </div>
                  </div>
                )}


                {/* ========================================================
                    TAB: DIÁRIO EMOCIONAL (MÓDULO 4 & 11)
                    ======================================================== */}
                {activeTab === 'diario' && (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8" id="journal-container">
                    
                    {/* Log diary sliders form */}
                    <div className="lg:col-span-8 bg-[#090f1d] p-6 rounded-2xl border border-white/5 space-y-6">
                      <div>
                        <h3 className="text-md font-bold text-white">LOGBOOK DIÁRIO COGNITIVO</h3>
                        <p className="text-xs text-slate-400">Avalie os parâmetros do seu córtex pré-frontal hoje para que o O.N.D.A. AI preveja as tendências adaptativas.</p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {[
                          { key: 'energia', name: 'Nível de Energia', color: 'accent-cyan-500' },
                          { key: 'confianca', name: 'Autoconfiança Esportiva', color: 'accent-amber-500' },
                          { key: 'clareza', name: 'Clareza Cognitiva', color: 'accent-blue-500' },
                          { key: 'presenca', name: 'Índice de Presença', color: 'accent-teal-500' },
                          { key: 'motivacao', name: 'Motivação de Retorno', color: 'accent-emerald-500' },
                          { key: 'ansiedade', name: 'Nível de Ansiedade', color: 'accent-rose-500' },
                          { key: 'recuperacao', name: 'Repouso / Sono', color: 'accent-purple-500' }
                        ].map((dim) => (
                          <div key={dim.key} className="bg-slate-950 p-4 rounded-xl border border-white/5 space-y-2">
                            <div className="flex justify-between items-center text-xs">
                              <span className="font-semibold text-slate-300">{dim.name}</span>
                              <span className="font-mono text-cyan-400 font-bold">{newJournalInput[dim.key as keyof typeof newJournalInput]}/10</span>
                            </div>
                            <input 
                              type="range" min="1" max="10" step="1"
                              value={newJournalInput[dim.key as keyof typeof newJournalInput]}
                              onChange={(e) => {
                                setNewJournalInput({
                                  ...newJournalInput,
                                  [dim.key]: Number(e.target.value)
                                });
                              }}
                              className={`w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer ${dim.color}`}
                            />
                          </div>
                        ))}
                      </div>

                      <div className="space-y-2">
                        <label className="text-xs font-semibold text-slate-300">Como estou me sentindo hoje? (Sensações textuais amplas)</label>
                        <textarea 
                          rows={3} 
                          value={newJournalInput.comoEstouHoje}
                          onChange={(e) => setNewJournalInput({ ...newJournalInput, comoEstouHoje: e.target.value })}
                          placeholder="Ex: Treino forte, leve gatilho de desconforto proprioceptivo no ombro ao realizar batida na junção rasa..." 
                          className="w-full bg-slate-950 border border-white/5 rounded-xl p-3 text-xs text-white focus:border-cyan-500 focus:outline-none"
                        />
                      </div>

                      {/* Mockup for Voice and video notes uploads */}
                      <div className="p-4 bg-slate-950 rounded-xl border border-dashed border-white/10 grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-pink-500/10 flex items-center justify-center border border-pink-500/20 text-pink-400">
                            <Volume2 className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="text-xs font-bold text-white">Anexar Registro de Áudio Tático</div>
                            <button 
                              onClick={() => alert('Simulador: Áudio gravado de 42 segundos sintonizando o som do mar de Saquarema.')} 
                              className="text-[10px] text-cyan-400 hover:underline text-left"
                            >
                              Simular Gravação de Voz do Atleta
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center border border-blue-500/20 text-blue-400">
                            <Video className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="text-xs font-bold text-white">Anexar Log de Vídeo (GoPro/Beach Side)</div>
                            <button 
                              onClick={() => alert('Simulador: Vídeo de drop técnico processado pela O.N.D.A. Biomechanics.')} 
                              className="text-[10px] text-cyan-400 hover:underline text-left"
                            >
                              Simular Envio de Imagem Marinha
                            </button>
                          </div>
                        </div>
                      </div>

                      <button 
                        id="save-journal-btn"
                        onClick={handleSaveJournal}
                        className="w-full bg-cyan-500 hover:bg-cyan-600 text-slate-950 font-bold py-3 px-4 rounded-xl text-xs transition"
                      >
                        Registrar Diário Corporal de Elite
                      </button>
                    </div>

                    {/* Historic index cards */}
                    <div className="lg:col-span-4 bg-[#090f1d] p-6 rounded-2xl border border-white/5 space-y-4">
                      <h3 className="text-xs font-bold font-mono text-slate-400 uppercase tracking-wider">HISTÓRICO DE CADASTROS RECENTES</h3>
                      <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
                        {journals.map((j) => (
                          <div key={j.id} className="p-3 bg-slate-950 rounded-xl border border-white/5">
                            <div className="flex justify-between text-[10px] font-mono font-bold text-cyan-400">
                              <span>Logs em {j.data}</span>
                              <span>P. {j.presenca}/10</span>
                            </div>
                            <p className="text-[11px] text-slate-300 mt-1 line-clamp-3 leading-snug">"{j.comoEstouHoje || 'Sem sensações textuais gravadas.'}"</p>
                            
                            <div className="grid grid-cols-4 gap-1 mt-2 text-[8px] font-mono text-slate-400 bg-slate-900 border border-white/5 p-1 rounded">
                              <span className="text-center">E: {j.energia}</span>
                              <span className="text-center text-amber-300">C: {j.confianca}</span>
                              <span className="text-center text-emerald-300">R: {j.recuperacao}</span>
                              <span className="text-center text-rose-300">A: {j.ansiedade}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                  </div>
                )}


                {/* ========================================================
                    TAB: NEURO-PROTOCOLOS (MÓDULO 5)
                    ======================================================== */}
                {activeTab === 'protocolos' && (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8" id="protocols-container">
                    
                    {/* List of active protocols list */}
                    <div className="lg:col-span-4 space-y-4">
                      <div className="p-4 bg-[#090f1d] rounded-xl border border-white/5">
                        <h3 className="text-sm font-bold text-white mb-2">NEURO-PROTOCOLOS COGNITIVOS</h3>
                        <p className="text-xs text-slate-400">Procedimentos estruturados para modelagem de estresse nas baterias.</p>
                      </div>

                      {[
                        { 
                          id: 'FLOW', 
                          title: 'PROTOCOLO FLOW', 
                          col: 'from-cyan-950 to-blue-950 border-cyan-500/20 text-cyan-400', 
                          desc: 'Sincronização e fluidez instintiva antes de entrar na água para baterias competitivas.',
                          dur: '15 minutos (Visualização ativa + Respiração Gamma)'
                        },
                        { 
                          id: 'PRESENCA', 
                          title: 'PROTOCOLO PRESENÇA', 
                          col: 'from-emerald-950 to-teal-950 border-emerald-500/20 text-emerald-400', 
                          desc: 'Aterramento tátil e auditivo na areia para afastar projeções traumáticas de lesões anteriores.',
                          dur: '10 minutos (Som estático de arrebentações + Ancoragem)'
                        },
                        { 
                          id: 'RESET', 
                          title: 'PROTOCOLO RESET', 
                          col: 'from-rose-950 to-red-950 border-rose-500/20 text-rose-400', 
                          desc: 'RESET respiratório ultra-rápido para desinflar picos bruscos de ansiedade na rampa ou palanque de juízes.',
                          dur: '8 minutos (Descompressão celular tática)'
                        }
                      ].map((prot) => (
                        <div 
                          key={prot.id} 
                          className={`p-5 rounded-2xl bg-gradient-to-r border transition-all ${prot.col} ${activeProtocol === prot.id ? 'ring-2 ring-cyan-400' : 'opacity-80 hover:opacity-100'}`}
                        >
                          <h4 className="text-md font-bold tracking-tight">{prot.title}</h4>
                          <p className="text-xs text-slate-300 mt-1 leading-relaxed">{prot.desc}</p>
                          <div className="text-[10px] bg-slate-900/80 px-2 py-1 border border-white/5 rounded mt-3 inline-block">
                            {prot.dur}
                          </div>
                          
                          <button 
                            id={`launch-protocol-${prot.id}`}
                            onClick={() => launchProtocol(prot.id as any)}
                            className="mt-4 w-full bg-white hover:bg-slate-100 text-slate-950 text-xs font-bold font-sans py-2 rounded-xl flex items-center justify-center gap-1 transition"
                          >
                            <Play className="w-3.5 h-3.5 fill-slate-950" /> Iniciar Protocolo Guiado
                          </button>
                        </div>
                      ))}
                    </div>

                    {/* Interactive central simulation step widget */}
                    <div className="lg:col-span-8 bg-[#090f1d] p-6 rounded-2xl border border-white/5 flex flex-col justify-between min-h-[500px]">
                      {activeProtocol ? (
                        <div className="space-y-6 flex-1 flex flex-col justify-between">
                          
                          <div className="flex justify-between items-center border-b border-white/5 pb-4">
                            <div>
                              <span className="text-xs font-mono text-cyan-400 uppercase tracking-widest">SESSÃO NEUROATIVADA EM ANDAMENTO</span>
                              <h3 className="text-lg font-bold text-white">Guia Ativo de {activeProtocol}</h3>
                            </div>
                            <span className="font-mono text-xs text-slate-400 bg-slate-950 px-3 py-1.5 rounded-full border border-white/10">
                              Cronômetro: <strong className="text-cyan-400">{Math.floor(protocolTimer / 60)}:{String(protocolTimer % 60).padStart(2, '0')}</strong>
                            </span>
                          </div>

                          {/* Interactive visual breathing guide */}
                          <div className="flex flex-col items-center justify-center py-6 text-center">
                            
                            <div className="relative w-40 h-40 flex items-center justify-center">
                              {/* Background pulsing concentric waves inside the breathing circle */}
                              <div className={`absolute inset-0 rounded-full bg-cyan-500/10 border-2 border-cyan-500/30 transition-all duration-[4s] 
                                ${breatherState === 'inspire' ? 'scale-110' : breatherState === 'expire' ? 'scale-75' : 'scale-90'}`} 
                              />
                              <div className={`w-28 h-28 rounded-full bg-gradient-to-tr from-cyan-600 to-indigo-600 flex flex-col items-center justify-center border border-white/20 transition-all duration-[4s]
                                ${breatherState === 'inspire' ? 'scale-105 shadow-lg shadow-cyan-500/30' : breatherState === 'expire' ? 'scale-90' : 'scale-100'}`}
                              >
                                <Brain className="w-8 h-8 text-white animate-pulse" />
                                <span className="text-[10px] text-cyan-200 tracking-wider uppercase mt-1 font-semibold">{breatherState}</span>
                              </div>
                            </div>

                            <p className="text-white font-bold text-sm tracking-tight capitalize mt-6">
                              {breatherState === 'inspire' ? 'Inspire profundamente pelo nariz (4s)' : 
                               breatherState === 'retenha' ? 'Prenda a respiração e concentre a energia no peito (4s)' : 
                               breatherState === 'expire' ? 'Retire o ar calmamente relaxando a mandíbula (4s)' : 
                               'Repouse visualizando a rampa e união das águas (4s)'}
                            </p>
                            <p className="text-xs text-slate-400 max-w-sm mt-1 leading-normal">
                              Siga o ritmo da ondulação. Sua frequência respiratória está sendo modulada para 6 ciclos/min.
                            </p>
                          </div>

                          {/* Logging protocol outcome form after ending */}
                          <div className="p-4 bg-slate-950 rounded-xl border border-white/5 space-y-4">
                            <div className="text-xs font-bold text-slate-300">Gravar logs da sua calibragem:</div>
                            
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div>
                                <label className="text-[11px] text-slate-400">Gere foco de percepção inicial (1-10):</label>
                                <input 
                                  type="number" min="1" max="10" 
                                  value={protocolLogForm.focoAntes}
                                  onChange={(e) => setProtocolLogForm({ ...protocolLogForm, focoAntes: Number(e.target.value) })}
                                  className="w-full bg-slate-900 border border-white/10 rounded-lg p-2 text-xs text-white"
                                />
                              </div>
                              <div>
                                <label className="text-[11px] text-slate-400 font-bold text-cyan-400">Seu Foco calibrado imediato (1-10):</label>
                                <input 
                                  type="number" min="1" max="10" 
                                  value={protocolLogForm.focoDepois}
                                  onChange={(e) => setProtocolLogForm({ ...protocolLogForm, focoDepois: Number(e.target.value) })}
                                  className="w-full bg-slate-900 border border-white/10 rounded-lg p-2 text-xs text-white font-mono text-cyan-300 font-bold"
                                />
                              </div>
                            </div>

                            <div>
                              <input 
                                type="text" 
                                value={protocolLogForm.impacto}
                                onChange={(e) => setProtocolLogForm({ ...protocolLogForm, impacto: e.target.value })}
                                placeholder="Impacto emocional percebido: Mente limpa, batimentos desacelerados..." 
                                className="w-full bg-slate-900 border border-white/10 rounded-lg p-2 text-xs text-white"
                              />
                            </div>

                            <div className="flex gap-2">
                              <button 
                                id="save-protocol-session-btn"
                                onClick={handleSaveProtocolLog}
                                className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2 px-4 rounded-lg text-xs transition"
                              >
                                Gravar Sessão Inteira no Histórico
                              </button>
                              <button 
                                id="cancel-protocol-btn"
                                onClick={resetActiveProtocol}
                                className="bg-white/5 hover:bg-white/10 text-slate-300 py-2 px-4 rounded-lg text-xs transition"
                              >
                                Sair sem salvar
                              </button>
                            </div>
                          </div>

                        </div>
                      ) : (
                        <div className="flex-1 flex flex-col items-center justify-center text-center p-6 space-y-3">
                          <Brain className="w-12 h-12 text-slate-600 animate-bounce" />
                          <h3 className="font-bold text-slate-300 text-md">Nenhum Guia de Sessão Ativo</h3>
                          <p className="text-xs text-slate-500 max-w-sm leading-relaxed">
                            Selecione um dos 3 neuro-protocolos à esquerda para inicializar o cronômetro respiratório e sintonizar os batimentos regenerativos guiados.
                          </p>
                        </div>
                      )}

                      {/* Historic list */}
                      {protocols.length > 0 && !activeProtocol && (
                        <div className="mt-6 pt-6 border-t border-white/5">
                          <h4 className="text-xs font-mono font-bold text-slate-400 uppercase tracking-widest mb-3">HISTÓRICO ATIVO DE EXECUTADOS</h4>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                            {protocols.slice(0,3).map((use) => (
                              <div key={use.id} className="p-3 bg-slate-950 rounded-lg border border-white/5 text-[11px] space-y-1.5">
                                <div className="flex justify-between items-center font-bold">
                                  <span className="text-cyan-400 font-mono">#{use.protocoloTipo}</span>
                                  <span className="text-slate-500 text-[9px] font-mono">{use.data}</span>
                                </div>
                                <div className="text-slate-300 leading-tight">Foco de {use.focoAntes} para <strong className="text-emerald-400">{use.focoDepois}</strong></div>
                                <div className="text-[10px] text-slate-500 line-clamp-1 italic">"{use.impactoEmocional}"</div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                    </div>
                  </div>
                )}


                {/* ========================================================
                    TAB: TEMPORADA (MÓDULO 3)
                    ======================================================== */}
                {activeTab === 'temporada' && (
                  <div className="space-y-6" id="season-container">
                    
                    <div className="bg-[#090f1d] p-6 rounded-2xl border border-white/5 flex flex-wrap justify-between items-center gap-4">
                      <div>
                        <h3 className="text-md font-bold text-white">PLANEJAMENTO DA TEMPORADA DE RETORNO</h3>
                        <p className="text-xs text-slate-400">Calendário anual de campeonatos do Challenger Series e treinos de elite ONDA.</p>
                      </div>

                      <button 
                        id="add-event-modal-trigger"
                        onClick={() => {
                          const tit = prompt("Título do evento:");
                          const loc = prompt("Localização:");
                          const desc = prompt("Descrição resumida:");
                          const dataIn = prompt("Data Início (YYYY-MM-DD):") || '2026-06-15';
                          if (tit && loc) {
                            setNewEventInput({ titulo: tit, tipo: 'treino', dataInicio: dataIn, localizacao: loc, descricao: desc || '' });
                            setTimeout(() => handleSaveEvent(), 150);
                          }
                        }}
                        className="bg-cyan-500 hover:bg-cyan-600 text-slate-950 font-bold font-sans text-xs px-3.5 py-1.5 rounded-lg flex items-center gap-1 transition"
                      >
                        <Plus className="w-4 h-4" /> Adicionar Campeonato/Treino ao Calendário
                      </button>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                      {/* Active roadmap timelines list */}
                      <div className="lg:col-span-8 bg-[#090f1d] p-6 rounded-2xl border border-white/5 space-y-4">
                        <h3 className="text-sm font-bold text-slate-200">ROADMAP ATIVO DO ATLETA PILOTO</h3>
                        
                        <div className="space-y-3">
                          {events.map((e) => (
                            <div key={e.id} className="p-4 bg-slate-950 rounded-xl border border-white/5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:border-cyan-500/20 transition">
                              <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                  <span className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded uppercase ${e.tipo === 'campeonato' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' : 'bg-blue-500/10 text-blue-400 border border-blue-500/20'}`}>
                                    {e.tipo}
                                  </span>
                                  <span className="text-xs text-slate-500 font-mono">{e.dataInicio}</span>
                                </div>
                                <h4 className="text-sm font-bold text-white mt-1">{e.titulo}</h4>
                                <p className="text-xs text-slate-400">{e.descricao}</p>
                              </div>

                              <div className="flex flex-col items-end gap-1 shrink-0">
                                <span className="text-xs text-slate-400 flex items-center gap-1 font-mono">
                                  <Compass className="w-3.5 h-3.5" /> {e.localizacao}
                                </span>
                                
                                {e.status === 'concluido' ? (
                                  <span className="text-xs text-emerald-400 font-bold bg-emerald-950/40 px-2.5 py-0.5 border border-emerald-500/10 rounded-full">
                                    Concluído: {e.resultado}
                                  </span>
                                ) : (
                                  <span className="text-xs text-amber-400 font-bold bg-amber-950/40 px-2.5 py-0.5 border border-amber-500/10 rounded-full">
                                    Aguardando Campanha
                                  </span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Calendar simulator context */}
                      <div className="lg:col-span-4 bg-[#090f1d] p-6 rounded-2xl border border-white/5 space-y-6">
                        <div>
                          <h3 className="text-sm font-bold text-slate-200">VISUALIZADOR MENSAL (JUNHO 2026)</h3>
                          <p className="text-xs text-slate-500 mt-1">Simulação tática de dias de treino e avaliação física médica.</p>
                        </div>

                        {/* Beautiful mini calendar grid mockup */}
                        <div className="bg-slate-950 p-4 rounded-xl border border-white/5">
                          <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-mono text-slate-500 pb-2 border-b border-white/5">
                            <span>D</span><span>S</span><span>T</span><span>Q</span><span>Q</span><span>S</span><span>S</span>
                          </div>
                          <div className="grid grid-cols-7 gap-1 text-center text-xs mt-2 font-mono">
                            {Array.from({ length: 31 }).map((_, index) => {
                              const day = index + 1;
                              const isToday = day === 5;
                              const isCheckpoint = day === 8;
                              const isIndoCamp = day >= 12 && day <= 25;

                              let bgClass = 'text-slate-400 hover:bg-white/5';
                              if (isToday) bgClass = 'bg-cyan-500 text-slate-950 font-bold rounded-lg';
                              if (isCheckpoint) bgClass = 'bg-amber-500/20 text-amber-300 border border-amber-500/50 rounded-lg';
                              if (isIndoCamp) bgClass = 'bg-blue-500/20 text-blue-300 rounded-lg';

                              return (
                                <div key={day} className={`p-2 transition relative ${bgClass}`}>
                                  <span>{day}</span>
                                  {(isCheckpoint || isIndoCamp) && (
                                    <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-cyan-400" />
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        <div className="bg-slate-950 p-4 rounded-xl border border-white/5 space-y-2 text-xs">
                          <div className="font-bold text-slate-300">Legendas:</div>
                          <div className="flex items-center gap-2"><div className="w-2.5 h-2.5 bg-cyan-500 rounded" /> <span>Hoje</span></div>
                          <div className="flex items-center gap-2"><div className="w-2.5 h-2.5 bg-blue-500/20 border border-blue-400/50 rounded" /> <span>Treino Técnico G-Land (Indonésia)</span></div>
                          <div className="flex items-center gap-2"><div className="w-2.5 h-2.5 bg-amber-500/20 border border-amber-400/50 rounded" /> <span>Avaliação Biomecânica / Ombro</span></div>
                        </div>
                      </div>
                    </div>

                  </div>
                )}


                {/* ========================================================
                    TAB: PÓS-EVENTO (MÓDULO 8)
                    ======================================================== */}
                {activeTab === 'posevento' && (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8" id="reports-container">
                    
                    {/* Log post event report form */}
                    <div className="lg:col-span-7 bg-[#090f1d] p-6 rounded-2xl border border-white/5 space-y-6">
                      <div>
                        <h3 className="text-md font-bold text-white">GRAVAR RELATÓRIO PÓS-BATERIA COMPLETO</h3>
                        <p className="text-xs text-slate-400">Analise minuciosamente os estados cognitivos pós-competição e resgate os aprendizados práticos.</p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-slate-300">Evento Correspondente</label>
                          <input 
                            type="text" 
                            value={newReportInput.eventoNome}
                            onChange={(e) => setNewReportInput({ ...newReportInput, eventoNome: e.target.value })}
                            placeholder="Ex: Bonsoy Gold Coast Pro ou Bateria Treino"
                            className="w-full bg-slate-950 border border-white/5 rounded-xl p-3 text-xs text-white"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-slate-300">Resultado Oficial Obtido</label>
                          <input 
                            type="text" 
                            value={newReportInput.resultado}
                            onChange={(e) => setNewReportInput({ ...newReportInput, resultado: e.target.value })}
                            placeholder="Ex: 5º Lugar do CS ou Vitória em bateria técnica"
                            className="w-full bg-slate-950 border border-white/5 rounded-xl p-3 text-xs text-white"
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="text-xs font-semibold text-slate-300">Como estava seu estado mental PRÉ-EVENTO? (Ansiedade, receio do ombro?)</label>
                        <textarea 
                          rows={2}
                          value={newReportInput.emocoesPre}
                          onChange={(e) => setNewReportInput({ ...newReportInput, emocoesPre: e.target.value })}
                          placeholder="Ansiedade moderada no paddock..." 
                          className="w-full bg-slate-950 border border-white/5 rounded-xl p-3 text-xs text-white focus:outline-none"
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="text-xs font-semibold text-slate-300">Como lidou com o foco mental DURANTE as ondas/baterias?</label>
                        <textarea 
                          rows={2}
                          value={newReportInput.emocoesDurante}
                          onChange={(e) => setNewReportInput({ ...newReportInput, emocoesDurante: e.target.value })}
                          placeholder="Foquei na respiração quadrada no line-up..." 
                          className="w-full bg-slate-950 border border-white/5 rounded-xl p-3 text-xs text-white focus:outline-none"
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="text-xs font-semibold text-slate-300">Quais Aprendizados e Ajustes de Mindset são necessários?</label>
                        <textarea 
                          rows={2}
                          value={newReportInput.aprendizados}
                          onChange={(e) => setNewReportInput({ ...newReportInput, aprendizados: e.target.value })}
                          placeholder="Preciso antecipar o Protocolo de Flow..." 
                          className="w-full bg-slate-950 border border-white/5 rounded-xl p-3 text-xs text-white focus:outline-none"
                        />
                      </div>

                      <button 
                        id="save-report-btn"
                        onClick={handleSavePostReport}
                        className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 rounded-xl text-xs transition"
                      >
                        Compilar Relatório do Mestre Coach
                      </button>
                    </div>

                    {/* View report index card archives */}
                    <div className="lg:col-span-5 bg-[#090f1d] p-6 rounded-2xl border border-white/5 space-y-4">
                      <h3 className="text-xs font-bold font-mono text-slate-400 uppercase tracking-wider">MURAL DE RELATÓRIOS CONCLUÍDOS</h3>
                      <div className="space-y-4 max-h-[500px] overflow-y-auto pr-1">
                        {reports.map((rep) => (
                          <div key={rep.id} className="p-4 bg-slate-950 rounded-xl border border-white/5 space-y-2">
                            <div className="flex justify-between items-start">
                              <div>
                                <h4 className="text-xs font-bold text-white">{rep.eventoNome}</h4>
                                <span className="text-[10px] text-slate-500 font-mono">{rep.dataRegistro}</span>
                              </div>
                              <span className="text-xs bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 font-bold px-2 py-0.5 rounded">
                                {rep.resultado}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-300 italic">"Pré: {rep.emocoesPre}"</p>
                            <p className="text-[11px] text-slate-400 mt-1 leading-snug">"Aprendizados: {rep.aprendizados}"</p>
                          </div>
                        ))}
                      </div>
                    </div>

                  </div>
                )}


                {/* ========================================================
                    TAB: BIBLIOTECA (MÓDULO 10)
                    ======================================================== */}
                {activeTab === 'biblioteca' && (
                  <div className="space-y-6" id="library-container">
                    
                    <div className="bg-[#090f1d] p-6 rounded-2xl border border-white/5">
                      <h3 className="text-md font-bold text-white">CENTRAL DE DESENVOLVIMENTO NEUROCOGNITIVO</h3>
                      <p className="text-xs text-slate-400">Meditações táticas, visualizações de onda tridimensionais, áudios binaurais Gamma e masterclasses exclusivas para a elite esportiva.</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {[
                        { id: 'c-1', tit: "Visualização Mental de Teahupo\'o", cat: "visualizacao", dur: "12 min", desc: "Ancoragem sensorial de drop e controle corporal em tubos rápidos de esquerda, ressignificando o medo.", bg: 'https://images.unsplash.com/photo-1505118380757-91f5f5632de0?auto=format&fit=crop&q=80&w=300' },
                        { id: 'c-2', tit: "Aterramento Tático do Surfista", cat: "meditacao", dur: "8 min", desc: "Exercício de presença somática na areia respirando junto ao ritmo das arrebentações marinhas.", bg: 'https://images.unsplash.com/photo-1519046904884-53103b34b206?auto=format&fit=crop&q=80&w=300' },
                        { id: 'c-3', tit: "Frequência Gamma 40Hz", cat: "audio", dur: "20 min", desc: "Batidas binaurais estimuladoras de hiperfoco cognitivo, perfeitas para ativação pré-bateria instantânea.", bg: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&q=80&w=300' },
                        { id: 'c-4', tit: "Gestão da Derrota & Ressucitação Competitiva", cat: "aula", dur: "45 min", desc: "Masterclass exclusiva O.N.D.A. sobre como processar insatisfação nas notas e realocar energia vital.", bg: 'https://images.unsplash.com/photo-1517649763962-0c623066013b?auto=format&fit=crop&q=80&w=300' },
                        { id: 'c-5', tit: "Superando o Trauma de Lesões Graves", cat: "treinamento", dur: "30 min", desc: "Treinamento sobre reeducação proprioceptiva e eliminação dos reflexos de contração de defesa corporal.", bg: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&q=80&w=300' }
                      ].map((item) => (
                        <div key={item.id} className="bg-[#090f1d] rounded-2xl border border-white/5 overflow-hidden hover:border-cyan-500/20 transition flex flex-col justify-between">
                          <div>
                            <div className="h-32 w-full relative">
                              <img src={item.bg} className="w-full h-full object-cover" alt="" />
                              <div className="absolute top-2 right-2 bg-slate-950/80 px-2 py-0.5 rounded text-[9px] font-mono font-bold text-cyan-400 capitalize">
                                {item.cat}
                              </div>
                            </div>
                            <div className="p-4 space-y-2">
                              <h4 className="text-xs font-bold text-white leading-snug">{item.tit}</h4>
                              <p className="text-[11px] text-slate-400 leading-relaxed">{item.desc}</p>
                            </div>
                          </div>

                          <div className="p-4 pt-0 flex items-center justify-between">
                            <span className="text-[10px] text-slate-500 font-mono flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5" /> {item.dur}
                            </span>
                            <button 
                              onClick={() => alert(`Iniciando reprodutor do áudio "${item.tit}". Ajuste o fone e respire com o fone de ouvido de forma linear.`)}
                              className="bg-white/5 hover:bg-white/10 text-cyan-400 px-3 py-1 text-xs rounded-lg border border-white/10 font-bold flex items-center gap-1"
                            >
                              <Play className="w-3.5 h-3.5 fill-cyan-400" /> Ouvir Áudio
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                  </div>
                )}


                {/* ========================================================
                    TAB: ONDAAI ASSISTANT CHALLENGE (MÓDULO 6)
                    ======================================================== */}
                {activeTab === 'onda-ai' && (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8" id="onda-ai-container">
                    
                    {/* Chat log window */}
                    <div className="lg:col-span-8 bg-[#090f1d] p-6 rounded-2xl border border-white/5 flex flex-col justify-between min-h-[550px]">
                      <div className="space-y-4 flex-1 flex flex-col justify-between">
                        
                        <div className="flex items-center gap-3 border-b border-white/5 pb-4">
                          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-400 to-blue-600 flex items-center justify-center">
                            <Sparkles className="w-5 h-5 text-slate-950" />
                          </div>
                          <div>
                            <h3 className="text-sm font-bold text-white">O.N.D.A. AI - Mentor de Elite</h3>
                            <p className="text-[10px] uppercase font-mono text-cyan-400">Sintonizador neural ativo (Gemini 3.5 Flash)</p>
                          </div>
                        </div>

                        {/* Interactive message feeds */}
                        <div className="space-y-4 max-h-[350px] overflow-y-auto pr-1 my-4 flex-1">
                          {chatHistory.length === 0 && (
                            <div className="text-center p-8 text-xs text-slate-500 max-w-md mx-auto space-y-2">
                              <Sparkles className="w-8 h-8 text-cyan-400/20 mx-auto animate-bounce" />
                              <div className="font-bold text-slate-400">Estou com o canal calibrado para Saquarema!</div>
                              <p className="leading-relaxed">Ancoro simulações da sua lesão no ombro direito, frequência Gamma respiratória e o seu ranking no Challenger Series. O que quer calibrar hoje?</p>
                            </div>
                          )}

                          {chatHistory.map((m) => (
                            <div 
                              key={m.id} 
                              className={`flex gap-3 max-w-[85%] ${m.role === 'user' ? 'ml-auto flex-row-reverse' : 'mr-auto'}`}
                            >
                              <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${m.role === 'user' ? 'bg-cyan-500 text-slate-950' : 'bg-slate-800 text-cyan-400'}`}>
                                {m.role === 'user' ? <User className="w-4 h-4" /> : <Brain className="w-4 h-4" />}
                              </div>
                              <div className={`p-3 rounded-xl text-xs leading-relaxed ${m.role === 'user' ? 'bg-cyan-500 text-slate-950 font-medium' : 'bg-slate-950/80 text-slate-300 border border-white/5'}`}>
                                {m.text}
                                <span className={`block text-[8px] mt-1.5 text-right font-mono ${m.role === 'user' ? 'text-slate-800' : 'text-slate-500'}`}>
                                  {m.timestamp}
                                </span>
                              </div>
                            </div>
                          ))}

                          {chatLoading && (
                            <div className="flex gap-2 items-center text-xs text-slate-500 pl-4">
                              <RefreshCw className="w-3.5 h-3.5 animate-spin text-cyan-400" />
                              <span>IA O.N.D.A. AI está estimulando o cerebelo...</span>
                            </div>
                          )}
                        </div>

                        {/* Fast suggestions buttons list */}
                        <div className="flex flex-wrap gap-2 py-3 border-t border-white/5">
                          <button 
                            onClick={() => {
                              setChatInput('Tenho receio do ombro direito na manobra de Teahupo\'o pós-cirurgia.');
                            }}
                            className="text-[10px] bg-slate-950 border border-white/5 px-2.5 py-1 rounded bg-hover text-slate-400 hover:text-white"
                          >
                            Dúvida sobre o Ombro e Medo pós-cirúrgico
                          </button>
                          <button 
                            onClick={() => {
                              setChatInput('Como o Protocolo RESET ajuda se os juizes derem notas baixas injustas?');
                            }}
                            className="text-[10px] bg-slate-950 border border-white/5 px-2.5 py-1 rounded bg-hover text-slate-400 hover:text-white"
                          >
                            Lidar com Notas Baixas (Juízes)
                          </button>
                          <button 
                            onClick={() => {
                              setChatInput('Preciso me acalmar para o US Open, me dê uma rotina pré-bateria.');
                            }}
                            className="text-[10px] bg-slate-950 border border-white/5 px-2.5 py-1 rounded bg-hover text-slate-400 hover:text-white"
                          >
                            Rotina de Ansiedade pré-bateria
                          </button>
                        </div>

                        {/* Interactive message input */}
                        <div className="flex gap-2">
                          <input 
                            type="text" 
                            value={chatInput}
                            onChange={(e) => setChatInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleSendChatMessage()}
                            placeholder="Perguntar ao O.N.D.A. AI..." 
                            className="flex-1 bg-slate-950 border border-white/5 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-400"
                          />
                          <button 
                            id="send-chat-ai-btn"
                            onClick={handleSendChatMessage}
                            className="bg-cyan-500 hover:bg-cyan-600 text-slate-950 font-sans font-bold text-xs px-4 rounded-xl transition"
                          >
                            Enviar
                          </button>
                        </div>

                      </div>
                    </div>

                    {/* Left analytic panel view */}
                    <div className="lg:col-span-4 bg-[#090f1d] p-6 rounded-2xl border border-white/5 space-y-6">
                      <div>
                        <h3 className="text-sm font-bold text-slate-200">TELEMETRIA NEUROLÓGICA DA IA</h3>
                        <p className="text-xs text-slate-400">Status automatizados medidos pelas últimas oscilações diárias.</p>
                      </div>

                      {analyzing ? (
                        <div className="flex items-center gap-2 text-xs text-slate-400 py-4">
                          <RefreshCw className="w-4 h-4 animate-spin text-cyan-400" />
                          <span>Calculando correlações...</span>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          <div className="bg-slate-950 p-4 rounded-xl border border-white/5 text-xs">
                            <span className="text-[10px] uppercase font-mono font-bold text-cyan-400">Perfil Emocional Consolidado:</span>
                            <p className="text-slate-300 mt-1 leading-normal">
                              {aiAnalysis ? aiAnalysis.resumoEmocional : "Estabilidade neuropsicológica preservada com foco reativo em evolução ativa."}
                            </p>
                          </div>

                          <div className="bg-slate-950 p-4 rounded-xl border border-white/5 space-y-2">
                            <span className="text-[10px] uppercase font-mono font-bold text-emerald-400">Insights Comportamentais:</span>
                            <ul className="text-xs text-slate-300 space-y-2 leading-relaxed">
                              {aiAnalysis?.insights ? aiAnalysis.insights.map((insight: string, idx: number) => (
                                <li key={idx} className="flex gap-1.5 items-start">
                                  <ChevronRight className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" /> <span>{insight}</span>
                                </li>
                              )) : (
                                <>
                                  <li className="flex gap-1.5 items-start">
                                    <ChevronRight className="w-4 h-4 text-cyan-400 shrink-0" /> <span>O trauma muscular pós-cirúrgico reside nas lembranças inconscientes do atleta ao remar na rampa.</span>
                                  </li>
                                  <li className="flex gap-1.5 items-start">
                                    <ChevronRight className="w-4 h-4 text-cyan-400 shrink-0" /> <span>Houve melhora de 35% no índice de auto-percepção de presença quando adotados os Protocolos respiratórios.</span>
                                  </li>
                                </>
                              )}
                            </ul>
                          </div>

                          <div className="p-4 bg-slate-950 rounded-xl border border-white/5 grid grid-cols-2 gap-4 text-center">
                            <div>
                              <span className="text-[9px] uppercase font-mono text-slate-500">Recuperação</span>
                              <div className="text-lg font-bold text-cyan-400 font-mono">
                                {aiAnalysis ? aiAnalysis.tempoMedioRecuperacaoHoras : "16"} Horas
                              </div>
                            </div>
                            <div>
                              <span className="text-[9px] uppercase font-mono text-slate-500">Flow Score</span>
                              <div className="text-lg font-bold text-emerald-400 font-mono">
                                {aiAnalysis ? aiAnalysis.indiceFlowCalculado : "78"}%
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      <button 
                        id="reconnect-telemetry-btn"
                        onClick={triggerAiAnalysis}
                        className="w-full bg-white/5 hover:bg-white/10 text-xs border border-white/10 text-slate-300 rounded-lg py-2 transition"
                      >
                        Forçar Recálculo de Algoritmos IA
                      </button>
                    </div>

                  </div>
                )}


                {/* ========================================================
                    TAB: COACH SUITE (ÁREA DO MENTOR)
                    ======================================================== */}
                {activeTab === 'coach-suite' && (
                  <div className="space-y-6" id="coach-suite-container">
                    
                    <div className="bg-[#090f1d] p-6 rounded-2xl border border-white/5">
                      <div className="flex flex-wrap justify-between items-center gap-4">
                        <div>
                          <h3 className="text-md font-bold text-white">SUITE DE ATENDIMENTO DE MENTORES ONDA</h3>
                          <p className="text-xs text-slate-400">Analise os relatórios dos atletas sob sua tutela tática e crie planos direcionados.</p>
                        </div>
                        <span className="text-xs bg-indigo-500/20 text-indigo-300 font-bold px-3 py-1.5 border border-indigo-500/20 rounded-lg">
                          Coach Mental: Dr. Roberto Marques
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                      {/* Athlete database list */}
                      <div className="lg:col-span-8 bg-[#090f1d] p-6 rounded-2xl border border-white/5 space-y-4">
                        <h4 className="text-xs font-bold font-mono text-slate-400 uppercase tracking-widest">Base de Atletas Supervisionados</h4>
                        
                        <div className="space-y-3">
                          <div className="p-4 bg-slate-950 rounded-xl border border-white/5 flex flex-wrap justify-between items-center gap-4">
                            <div className="flex items-center gap-3">
                              <img src={athlete?.fotoUrl} className="w-12 h-12 rounded-lg object-cover" alt="" />
                              <div>
                                <h4 className="text-sm font-bold text-white">{athlete?.nome}</h4>
                                <p className="text-xs text-cyan-400 font-mono">{athlete?.modalidade}</p>
                              </div>
                            </div>
                            <div className="text-right">
                              <span className="text-xs bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded font-mono">RETORNO EM ALTA</span>
                              <div className="text-xs text-slate-500 font-mono mt-1">Prontidão Mental: 82%</div>
                            </div>
                          </div>

                          <div className="p-4 bg-slate-950 rounded-xl border border-white/5 flex flex-wrap justify-between items-center gap-4 opacity-50">
                            <div className="flex items-center gap-3">
                              <div className="w-12 h-12 rounded-lg bg-slate-800 flex items-center justify-center font-bold text-slate-500">TS</div>
                              <div>
                                <h4 className="text-sm font-bold text-white">Thiago "Swell" Santos (Histórico Piloto #02)</h4>
                                <p className="text-xs text-slate-400 font-mono">Skate Park Pro (Fase Pré-Olímpica)</p>
                              </div>
                            </div>
                            <div className="text-right">
                              <span className="text-xs bg-amber-500/10 border border-amber-500/20 text-amber-400 px-2 py-0.5 rounded font-mono">LESIONADO</span>
                              <div className="text-xs text-slate-500 font-mono mt-1">Sessões adiadas</div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Diagnostic evaluations form direct trigger */}
                      <div className="lg:col-span-4 bg-[#090f1d] p-6 rounded-2xl border border-white/5 space-y-4">
                        <h4 className="text-xs font-bold font-mono text-slate-400 uppercase tracking-wider">REGISTRAR ENCONTRO CLÍNICO COGNITIVO</h4>
                        <p className="text-xs text-slate-400 leading-relaxed">Como mestre coach, registre as diretrizes dadas ao surfista Medina após visualizarem suas notas em Sydney.</p>

                        <div className="space-y-4">
                          <textarea 
                            rows={4}
                            placeholder="Anotações clínicas: Calibramos que o medo residual de balsa em Teahupo'o está associado ao desalinhamento de respiração." 
                            className="w-full bg-slate-950 border border-white/5 rounded-xl p-3 text-xs text-white"
                          />
                          <button 
                            id="save-clinical-note-btn"
                            onClick={() => alert('Notas clínicas incorporadas eletronicamente na ONDA Secure Databases.')}
                            className="w-full bg-indigo-600 hover:bg-indigo-500 font-bold py-2.5 rounded-xl text-xs transition"
                          >
                            Registrar Anotações Securas
                          </button>
                        </div>
                      </div>
                    </div>

                  </div>
                )}


                {/* ========================================================
                    TAB: GLOBAL ADMIN SUITE (DIRETORIA)
                    ======================================================== */}
                {activeTab === 'admin-suite' && (
                  <div className="space-y-6" id="admin-suite-container">
                    
                    <div className="bg-[#090f1d] p-6 rounded-2xl border border-white/5">
                      <h3 className="text-md font-bold text-white">DASHBOARD EXECUTIVO GLOBAL</h3>
                      <p className="text-xs text-slate-400">Administração geral de metodologias e licenciamento da clínica mental esportiva O.N.D.A.</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
                      {[
                        { title: 'Atletas Proprietários', count: '1', sub: 'Surfista Piloto Ativo', color: 'text-cyan-400' },
                        { title: 'Mentores / Coaches Clínicos', count: '4', sub: 'Dr. Roberto Marques + 3', color: 'text-indigo-400' },
                        { title: 'Pesos de Diagnósticos', count: '10', sub: '10 Vetores ativos', color: 'text-teal-400' },
                        { title: 'Fases do Roadmap de Expansão', count: '4 Fases', sub: 'MVP ao Escalar Secundário', color: 'text-amber-400' }
                      ].map((item, i) => (
                        <div key={i} className="bg-[#090f1d] p-5 rounded-2xl border border-white/5">
                          <span className="text-[10px] text-slate-500 font-mono tracking-widest block uppercase">{item.title}</span>
                          <div className={`text-2xl font-bold font-mono mt-2 ${item.color}`}>{item.count}</div>
                          <span className="text-xs text-slate-400 mt-1 block">{item.sub}</span>
                        </div>
                      ))}
                    </div>

                    <div className="bg-[#090f1d] p-6 rounded-2xl border border-white/5 space-y-4">
                      <h3 className="text-sm font-bold text-slate-200">GERENCIAMENTO METODOLÓGICO CLÍNICO</h3>
                      <div className="p-4 bg-slate-950 rounded-xl border border-white/5 text-xs text-slate-400 space-y-2 leading-relaxed">
                        <p>O Administrador Master tem controle absoluto sobre as fórmulas e equações do Mapa Neuroemocional de todos os usuários.</p>
                        <ul className="list-disc pl-5 space-y-1">
                          <li>Fórmula Ativa: <code className="bg-slate-900 px-1 py-0.5 rounded font-mono text-cyan-300">OverallPerformance = Sum(All 10 Dimensions) / 10</code></li>
                          <li>Integração Wearables habilitada para futuras etapas Whoop / Oura Ring / Garmin API.</li>
                        </ul>
                      </div>
                    </div>

                  </div>
                )}


                {/* ========================================================
                    TAB: BLUEPRINT & DELIVERY (MÓDULOS ESBOÇO CHAVE)
                    ======================================================== */}
                {activeTab === 'blueprint' && (
                  <div className="space-y-8" id="blueprint-container">
                    
                    <div className="bg-gradient-to-r from-blue-950/40 via-amber-950/20 to-slate-900 border border-amber-500/20 p-6 rounded-2xl">
                      <div className="flex items-center gap-2 text-amber-400 text-xs font-mono font-bold tracking-widest uppercase mb-2">
                        <Award className="w-5 h-5 animate-pulse" /> PITCH DE ENGENHARIA & PLANO DE MONETIZAÇÃO
                      </div>
                      <h2 className="text-lg font-bold text-white font-sans leading-tight">ENTREGA DE PROJETO O.N.D.A. COMPLETE BLUEPRINT</h2>
                      <p className="text-xs text-slate-300 max-w-4xl mt-2 leading-relaxed">
                        Compilado tático e robusto sobre arquitetura escalável e plano mercadológico para transformar o O.N.D.A. na principal plataforma de performance mental esportiva da América Latina.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                      {/* Part 1: Architecture & Databse schemas */}
                      <div className="bg-[#090f1d] p-6 rounded-2xl border border-white/5 space-y-4">
                        <h3 className="text-sm font-bold text-amber-300 font-mono tracking-wider flex items-center gap-2">
                          <Database className="w-4 h-4" /> 1. ARQUITETURA E MODELAGEM DE BANCO DE DADOS
                        </h3>
                        
                        <div className="space-y-4">
                          <div className="p-4 bg-slate-950 rounded-xl border border-white/5 text-xs space-y-2 leading-relaxed">
                            <strong className="text-white block font-mono">A. Topologia Física de Microsserviços:</strong>
                            <p className="text-slate-400">
                              O sistema utiliza uma topologia SPA em React + Node.js Express no frontend, integrada com um gateway PostgreSQL via Cloud SQL. Um barramento secundário com Pub/Sub gerencia gatilhos inteligentes disparados ao O.N.D.A. AI (serviços de IA em nuvem de baixa latência).
                            </p>
                          </div>

                          <div className="p-4 bg-slate-950 rounded-xl border border-white/5 text-xs space-y-2">
                            <strong className="text-white block font-mono">B. Esquema Relacional de Atletas (PostgreSQL/SQL):</strong>
                            <pre className="text-cyan-300 bg-slate-900/80 p-3 rounded text-[10px] overflow-x-auto font-mono">
{`CREATE TABLE atletas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome VARCHAR(150) NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  ranking VARCHAR(50),
  objetivo TEXT,
  criado_em TIMESTAMP DEFAULT NOW()
);

CREATE TABLE diarios_onda (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  atleta_id UUID REFERENCES atletas(id) ON DELETE CASCADE,
  energia INT CHECK (energia BETWEEN 1 AND 10),
  presenca INT CHECK (presenca BETWEEN 1 AND 10),
  como_estou TEXT,
  data_log DATE DEFAULT CURRENT_DATE
);`}
                            </pre>
                          </div>
                        </div>
                      </div>

                      {/* Part 2: Monetization and LatAm Plan */}
                      <div className="bg-[#090f1d] p-6 rounded-2xl border border-white/5 space-y-4">
                        <h3 className="text-sm font-bold text-amber-300 font-mono tracking-wider flex items-center gap-2">
                          <Compass className="w-4 h-4" /> 2. MODELO DE NEGÓCIOS & MONETIZAÇÃO ELITE
                        </h3>
                        
                        <div className="space-y-4 text-xs text-slate-300 leading-relaxed">
                          <div className="p-4 bg-slate-950 rounded-xl border border-white/5 space-y-1.5">
                            <span className="font-bold text-white block">SaaS Premium para Confederações e Clubes:</span>
                            <p className="text-slate-400">
                              Venda corporativa (B2B) de planos de gestão mental de temporadas para grandes comitês (ex: Comitê Olímpico, Confederação Brasileira de Surf, clubes da Série A). Cobrança anual por atleta cadastrado.
                            </p>
                          </div>

                          <div className="p-4 bg-slate-950 rounded-xl border border-white/5 space-y-1.5">
                            <span className="font-bold text-white block">Licenciamento de Metodologia para Psicólogos:</span>
                            <p className="text-slate-400">
                              Os profissionais de psicologia desportiva pagam mensalidade recorrida de R$ 249,00 para gerenciar seus respectivos pacientes utilizando a interface de diagnóstico, relatórios pós-evento e sugestões da IA O.N.D.A. AI.
                            </p>
                          </div>

                          <div className="p-4 bg-slate-950 rounded-xl border border-white/5 space-y-1.5">
                            <span className="font-bold text-white block">Versão de Escala de Baixa Prontidão (B2C):</span>
                            <p className="text-slate-400">
                              Atletas amadores que treinam para Meia Maratona, Surf Amador, Triatlo e Crossfit podem assinar o plano "ONDA Flow Club" por R$ 39,90/mês para usarem a biblioteca de meditações táticas, diário e check-ins inteligentes autônomos.
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Part 3: LatAm Hegemon Roadmap */}
                      <div className="lg:col-span-2 bg-[#090f1d] p-6 rounded-2xl border border-white/5 space-y-4">
                        <h3 className="text-sm font-bold text-amber-300 font-mono tracking-wider flex items-center gap-2">
                          <Zap className="w-4 h-4" /> 3. PLANO DE CONQUISTA DA AMÉRICA LATINA (FASES DE ROADMAP)
                        </h3>

                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                          {[
                            { phase: 'FASE 1: MVP Piloto', desc: 'Validação estreita da ferramenta com Gabriel Medina na campanha de volta ao CT. Calibragem dos 12 módulos e segurança.' },
                            { phase: 'FASE 2: Escala Brasil', desc: 'Tracionar o software para confederações brasileiras de esportes radicais (COB, CBSurf, CBTenis). Parcerias com clínicas físicas.' },
                            { phase: 'FASE 3: Expansão LatAm', desc: 'Tradução integral para Espanhol. Lançamento em mercados prioritários como Argentina (futebol), Chile (esportes de neve) e Peru (surf de pointbreak).' },
                            { phase: 'FASE 4: Wearable Sync', desc: 'Estreia da integração automatizada com Whoop, Garmin e Apple Watch para leitura de frequência cardíaca de variabilidade (HRV) em tempo real.' }
                          ].map((item, id) => (
                            <div key={id} className="p-4 bg-slate-950 rounded-xl border border-white/5 hover:border-amber-500/30 transition text-xs">
                              <div className="font-mono font-bold text-amber-300 tracking-wider block mb-1">{item.phase}</div>
                              <p className="text-slate-400 text-[11px] leading-relaxed">{item.desc}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                  </div>
                )}

              </>
            )}

          </div>

        </main>

      </div>

    </div>
  );
}
