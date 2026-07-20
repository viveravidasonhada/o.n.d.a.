/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef, FormEvent } from 'react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { activationsLibrary, ActivationConfig, ActivationStep } from './activations';
import { getCoachRecommendation, CoachRecommendation } from './coach';
import { 
  Activity, AlertTriangle, Award, Bell, BookOpen, Brain, Calendar, Check, CheckCircle, 
  ChevronRight, Clock, Compass, Database, FileText, Heart, Home, Info, Layers, 
  Lock, LogOut, MessageSquare, Play, Plus, RefreshCw, Sliders, Sparkles, 
  Trash2, Edit, TrendingUp, User, Users, Video, Volume2, Zap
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
  const [sessionHistory, setSessionHistory] = useState<any[]>([
    {
      session_id: 'sess-1',
      athlete_id: 'simulated-medina',
      started_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
      ended_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000 + 10 * 60000).toISOString(),
      initial_state: 'Hipervigilância',
      recommended_activation: 'RESET',
      activation_executed: 'RESET',
      completed: true,
      final_state: 'Mais estável',
      duration: 600
    },
    {
      session_id: 'sess-2',
      athlete_id: 'simulated-medina',
      started_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
      ended_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000 + 5 * 60000).toISOString(),
      initial_state: 'Letargia',
      recommended_activation: 'IGNITION',
      activation_executed: 'IGNITION',
      completed: true,
      final_state: 'Mais desperto',
      duration: 300
    }
  ]);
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
  const [currentUser, setCurrentUser] = useState<{ id: string; email: string; nome: string; role?: 'atleta' | 'coach' | 'admin' } | null>(null);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [authEmail, setAuthEmail] = useState<string>('');
  const [authPassword, setAuthPassword] = useState<string>('');
  const [authNome, setAuthNome] = useState<string>('');
  const [authChosenRole, setAuthChosenRole] = useState<'atleta' | 'coach' | 'admin'>('atleta');
  const [authLoading, setAuthLoading] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [supabaseStatus, setSupabaseStatus] = useState<{ active: boolean; url: string | null; isPlaceholder?: boolean; errorReason?: string | null } | null>(null);

  // Session & Checkin Sprint 1 States
  const [showCheckinModal, setShowCheckinModal] = useState<boolean>(false);
  const [checkinStateSelection, setCheckinStateSelection] = useState<string>('');
  
  const [showSessionModal, setShowSessionModal] = useState<boolean>(false);
  const [currentSession, setCurrentSession] = useState<any>(null);
  const [sessionTimer, setSessionTimer] = useState<number>(0);
  const [isSessionTimerRunning, setIsSessionTimerRunning] = useState<boolean>(false);
  const [showSessionFeedback, setShowSessionFeedback] = useState<boolean>(false);
  const [sessionFeedbackInput, setSessionFeedbackInput] = useState<string>('');

  // Sprint 2: Activation Engine States
  const [activationStepIndex, setActivationStepIndex] = useState<number>(0);
  const [activationStepTimeLeft, setActivationStepTimeLeft] = useState<number>(0);
  const [activeActivationConfig, setActiveActivationConfig] = useState<ActivationConfig | null>(null);

  // Sprint 3: Coach Engine States
  const [showCoachRecommendationModal, setShowCoachRecommendationModal] = useState<boolean>(false);
  const [currentCoachInsight, setCurrentCoachInsight] = useState<CoachRecommendation | null>(null);

  // SaaS Multi-Role States
  const [mentorsList, setMentorsList] = useState<any[]>([]);
  const [athletesList, setAthletesList] = useState<any[]>([]);
  const [selectedAthleteId, setSelectedAthleteId] = useState<string>('simulated-medina');
  const [showCoachEntranceSelector, setShowCoachEntranceSelector] = useState<boolean>(false);
  
  // Admin form state for Mentor creation/editing
  const [newMentorForm, setNewMentorForm] = useState({
    nome: '', email: '', especialidade: '', telefone: '', regiao: '', atletasMaximos: 10, senha: '123'
  });
  const [editingMentorId, setEditingMentorId] = useState<string | null>(null);
  const [showMentorModal, setShowMentorModal] = useState(false);
  const [diagnosticResult, setDiagnosticResult] = useState<any>(null);
  const [diagnosticLoading, setDiagnosticLoading] = useState<boolean>(false);

  // Mentor form state for Athlete registration (complete fields!)
  const [newAthleteForm, setNewAthleteForm] = useState({
    nome: '',
    email: '',
    senha: '123',
    modalidade: 'Surf de Alta Performance',
    rankingAtual: 'Championship Tour Candidate',
    objetivoPrincipal: 'Equilíbrio mental e foco total',
    fotoUrl: 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&q=80&w=400',
    historicoEsportivo: 'Treinado nas bases táticas nacionais e sintonizado no ecossistema O.N.D.A.',
    patrocinadoresText: 'Red Bull, Oakley, Volcom',
    coachMental: 'Dr. Roberto Marques',
    preparadorFisico: 'Preparador Padrão',
    shaper: 'Beto Pranchas',
    empresario: 'Manager Prime',
    historicoEmocional: 'Estável com alta responsividade reativa',
    historicoLesoesText: 'Nenhuma lesão ativa recente',
    mentorId: 'mentor-1'
  });
  const [showAthleteModal, setShowAthleteModal] = useState(false);

  const fetchSaaSData = async () => {
    try {
      const resM = await fetch('/api/saas/mentors').then(r => r.json());
      setMentorsList(resM);
    } catch (e) {
      console.error('Erro ao buscar mentores:', e);
    }
    try {
      let url = '/api/saas/athletes';
      const storedUser = localStorage.getItem('onda_user');
      let parsed = currentUser;
      if (!parsed && storedUser) {
        try { parsed = JSON.parse(storedUser); } catch(e) {}
      }
      if (parsed?.role === 'coach') {
        url = `/api/saas/athletes?mentorId=${parsed.id}`;
      }
      const resA = await fetch(url).then(r => r.json());
      setAthletesList(resA);
    } catch (e) {
      console.error('Erro ao buscar atletas:', e);
    }
  };

  const runDiagnostic = async () => {
    setDiagnosticLoading(true);
    setDiagnosticResult(null);
    try {
      const response = await fetch('/api/admin/supabase-diagnostic');
      const data = await response.json();
      setDiagnosticResult(data);
    } catch (err: any) {
      setDiagnosticResult({ status: 'error', message: 'Erro na requisição: ' + err.message });
    } finally {
      setDiagnosticLoading(false);
    }
  };

  const handleSaveMentor = async (e: FormEvent) => {
    e.preventDefault();
    if (!newMentorForm.nome || !newMentorForm.email) {
      alert('Nome e E-mail são obrigatórios.');
      return;
    }

    try {
      const url = editingMentorId ? `/api/saas/mentors/${editingMentorId}` : '/api/saas/mentors';
      const method = editingMentorId ? 'PUT' : 'POST';
      
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newMentorForm)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao salvar mentor.');
      
      alert(data.message);
      setNewMentorForm({ nome: '', email: '', especialidade: '', telefone: '', regiao: '', atletasMaximos: 10, senha: '123' });
      setEditingMentorId(null);
      setShowMentorModal(false);
      fetchSaaSData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleDeleteMentor = async (id: string) => {
    if (!confirm('Deseja realmente remover este mentor da plataforma?')) return;
    try {
      const res = await fetch(`/api/saas/mentors/${id}`, { method: 'DELETE' });
      const data = await res.json();
      alert(data.message);
      fetchSaaSData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleRegisterAthlete = async (e: FormEvent) => {
    e.preventDefault();
    if (!newAthleteForm.nome || !newAthleteForm.email) {
       alert('Nome e E-mail são obrigatórios.');
       return;
    }

    try {
      const patrocinadores = newAthleteForm.patrocinadoresText.split(',').map(p => p.trim()).filter(Boolean);
      const historicoLesoes = newAthleteForm.historicoLesoesText.split(',').map(l => l.trim()).filter(Boolean);
      
      const resolvedMentorId = (currentRole === 'coach' && currentUser) 
        ? currentUser.id 
        : (newAthleteForm.mentorId || 'mentor-1');

      const bodyToSend = {
        nome: newAthleteForm.nome,
        email: newAthleteForm.email,
        senha: newAthleteForm.senha,
        modalidade: newAthleteForm.modalidade,
        rankingAtual: newAthleteForm.rankingAtual,
        objetivoPrincipal: newAthleteForm.objetivoPrincipal,
        fotoUrl: newAthleteForm.fotoUrl,
        historicoEsportivo: newAthleteForm.historicoEsportivo,
        patrocinadores,
        equipeTecnica: {
          coachMental: newAthleteForm.coachMental,
          preparadorFisico: newAthleteForm.preparadorFisico,
          shaper: newAthleteForm.shaper,
          empresario: newAthleteForm.empresario
        },
        historicoEmocional: newAthleteForm.historicoEmocional,
        historicoLesoes,
        linhaDoTempoCarreira: [
          { ano: new Date().getFullYear().toString(), titulo: 'Mapeamento de Elite', descricao: 'Atleta integrado ao O.N.D.A. Core.' }
        ],
        mentorId: resolvedMentorId
      };

      const res = await fetch('/api/saas/athletes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyToSend)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao cadastrar atleta.');

      alert(data.message);
      setShowAthleteModal(false);
      
      // Auto-select the newly registered athlete!
      if (data.athlete && data.athlete.id) {
        selectAthleteContext(data.athlete.id);
      }
      
      // Reset form structure
      setNewAthleteForm({
        nome: '',
        email: '',
        senha: '123',
        modalidade: 'Surf de Alta Performance',
        rankingAtual: 'Championship Tour Candidate',
        objetivoPrincipal: 'Equilíbrio mental e foco total',
        fotoUrl: 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&q=80&w=400',
        historicoEsportivo: 'Treinado nas bases táticas nacionais e sintonizado no ecossistema O.N.D.A.',
        patrocinadoresText: 'Red Bull, Oakley, Volcom',
        coachMental: 'Dr. Roberto Marques',
        preparadorFisico: 'Preparador Padrão',
        shaper: 'Beto Pranchas',
        empresario: 'Manager Prime',
        historicoEmocional: 'Estável com alta responsividade reativa',
        historicoLesoesText: 'Nenhuma lesão ativa recente',
        mentorId: resolvedMentorId
      });
      fetchSaaSData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleDeleteAthlete = async (id: string) => {
    if (!confirm('Deseja deletar este atleta de elite do ecossistema?')) return;
    try {
      const res = await fetch(`/api/saas/athletes/${id}`, { method: 'DELETE' });
      const data = await res.json();
      alert(data.message);
      fetchSaaSData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const selectAthleteContext = (athleteId: string) => {
    setSelectedAthleteId(athleteId);
    if (athleteId) {
      localStorage.setItem('onda_selected_athlete_id', athleteId);
    } else {
      localStorage.removeItem('onda_selected_athlete_id');
    }
    fetchAllData(athleteId);
  };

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
        if (parsed.role) {
          setCurrentRole(parsed.role);
          if (parsed.role === 'coach') {
            setActiveTab('coach-suite');
            const storedAthleteId = localStorage.getItem('onda_selected_athlete_id') || '';
            setSelectedAthleteId(storedAthleteId);
            if (storedAthleteId) {
              uid = storedAthleteId;
            } else {
              uid = '';
              setShowCoachEntranceSelector(true);
            }
          } else if (parsed.role === 'admin') {
            setActiveTab('admin-suite');
          } else {
            setActiveTab('dashboard');
          }
        }
      } catch (e) {
        console.warn('Failed parsing stored user session.');
      }
    }

    // Check Supabase connectivity status
    fetch('/api/auth/config')
      .then(r => r.json())
      .then(cfg => {
        setSupabaseStatus({ 
          active: cfg.supabaseActive, 
          url: cfg.supabaseUrl,
          isPlaceholder: cfg.isPlaceholder,
          errorReason: cfg.errorReason
        });
      })
      .catch(e => console.error(e));

    fetchAllData(uid);
    fetchSaaSData();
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
    alert('Fechamento da Performance compilado e analisado pela Coach O.N.D.A..');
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

  useEffect(() => {
    let interval: any;
    if (isSessionTimerRunning && currentSession) {
      interval = setInterval(() => {
        setSessionTimer((prev) => prev + 1);

        if (activeActivationConfig) {
          setActivationStepTimeLeft((prev) => {
            if (prev <= 1) {
              if (activationStepIndex < activeActivationConfig.steps.length - 1) {
                const nextIndex = activationStepIndex + 1;
                setActivationStepIndex(nextIndex);
                return activeActivationConfig.steps[nextIndex].durationSeconds || 0;
              } else {
                setIsSessionTimerRunning(false);
                setShowSessionFeedback(true);
                return 0;
              }
            }
            return prev - 1;
          });
        }
      }, 1000);
    } else {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [isSessionTimerRunning, currentSession, activeActivationConfig, activationStepIndex]);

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
        nome: authNome,
        role: authChosenRole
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
      const finalRole = userObj.role || authChosenRole || 'atleta';
      setCurrentRole(finalRole);
      
      if (finalRole === 'coach') {
        setSelectedAthleteId('');
        localStorage.removeItem('onda_selected_athlete_id');
        setActiveTab('coach-suite');
        setShowCoachEntranceSelector(true);
        fetchAllData(''); // Load empty data context first
      } else {
        fetchAllData(userObj.id);
      }
      
      fetchSaaSData();
      
      if (finalRole === 'admin') {
        setActiveTab('admin-suite');
      } else if (finalRole !== 'coach') {
        setActiveTab('dashboard');
      }
      
      alert(data.message);
    } catch (err: any) {
      setAuthError(err.message || 'Erro de conexão.');
    } finally {
      setAuthLoading(false);
    }
  };
  
  const handleGuestLogin = () => {
    const guest = { id: 'simulated-guigui', email: 'guest@guigui.com', nome: 'Wiggolly Dantas (Convidado)', role: 'atleta' as const };
    localStorage.setItem('onda_user', JSON.stringify(guest));
    setCurrentUser(guest);
    setCurrentRole('atleta');
    setActiveTab('dashboard');
    fetchAllData('simulated-guigui');
  };
  
  const handleLogout = () => {
    localStorage.removeItem('onda_user');
    setCurrentUser(null);
    setAthlete(null);
    setSelectedAthleteId('');
    setCurrentRole('atleta');
    setActiveTab('dashboard');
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
            <span className="px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 flex items-center gap-1.5 flex-row">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
              Conexão Segura Ativa • ONDA OS
            </span>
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
                Inicialize seu passaporte de inteligência mental para gerenciar de ponta a ponta o desempenho de elite com o O.N.D.A. OS.
              </p>
            </div>

            <form onSubmit={handleAuth} className="space-y-4">
              {authError && (
                <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-xs text-red-300 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{authError}</span>
                </div>
              )}

              {/* ROLE SELECTION DROPDOWN - ONLY SHOWN IN SIGNUP */}
              {authMode === 'signup' && (
                <div className="space-y-1">
                  <label className="text-[10px] font-mono uppercase tracking-wider text-slate-300 font-bold block">Seu Papel de Acesso</label>
                  <select
                    value={authChosenRole}
                    onChange={(e) => setAuthChosenRole(e.target.value as any)}
                    className="w-full bg-slate-950 border border-white/10 rounded-xl px-4 py-3 text-xs text-slate-200 focus:outline-none focus:border-cyan-500/50 transition cursor-pointer font-sans"
                  >
                    <option value="atleta">Atleta de Elite (Acesso ao Cockpit e Diários)</option>
                    <option value="coach">Mentor Clínico / Coach (Acompanhamento e Prontuários)</option>
                    <option value="admin">Diretoria Master / Diretor (Gestão de Licenças e Mentores)</option>
                  </select>
                  <p className="text-[10px] text-slate-500 font-sans mt-1">
                    Selecione o seu perfil operacional para sintonizar a interface correta de fábrica.
                  </p>
                </div>
              )}

              {authMode === 'signup' && (
                <div className="space-y-1">
                  <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block">Nome Completo</label>
                  <input
                    type="text"
                    value={authNome}
                    onChange={(e) => setAuthNome(e.target.value)}
                    placeholder="ex: Wiggolly Dantas"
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
                className="w-full bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-slate-950 font-bold py-3.5 px-4 rounded-xl text-sm transition-all flex items-center justify-center gap-2 shadow-lg shadow-cyan-400/10 cursor-pointer disabled:opacity-50 mt-2"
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
                  <span>Ainda não possui login? <button type="button" onClick={() => { setAuthMode('signup'); setAuthError(null); }} className="text-cyan-400 font-bold hover:underline">Criar Nova Conta</button></span>
                ) : (
                  <span>Já possui passaporte ativo? <button type="button" onClick={() => { setAuthMode('login'); setAuthError(null); }} className="text-cyan-400 font-bold hover:underline">Entrar na Conta</button></span>
                )}
              </div>

              <div className="relative flex py-2 items-center">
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
                <span>Entrar como Convidado (Guigui 2026)</span>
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

  const restrictedAthleteTabs = ['dashboard', 'perfil', 'diagnostico', 'diario', 'protocolos', 'temporada', 'posevento', 'biblioteca', 'onda-ai'];
  const isAthleteTabBlocked = (currentRole === 'coach') && !selectedAthleteId && restrictedAthleteTabs.includes(activeTab);

  const handleCheckinSubmit = () => {
    if (!checkinStateSelection) {
      alert('Selecione um estado para continuar.');
      return;
    }
    
    // Sprint 3: Motor de Decisão O.N.D.A.
    const recommendation = getCoachRecommendation(checkinStateSelection, journals);
    const rec = recommendation.recommendedActivationId;

    const session: any = {
      session_id: `sess-${Date.now()}`,
      athlete_id: athlete?.id || 'simulated-medina',
      started_at: new Date().toISOString(),
      ended_at: null,
      initial_state: checkinStateSelection,
      recommended_activation: rec,
      activation_executed: rec, // Default to recommended
      completed: false,
      final_state: '',
      feedback: '',
      metadata: {
        coachInsight: recommendation
      }
    };

    const config = activationsLibrary[rec];

    setCurrentSession(session);
    setActiveActivationConfig(config);
    setCurrentCoachInsight(recommendation);
    
    setActivationStepIndex(0);
    setActivationStepTimeLeft(config?.steps[0]?.durationSeconds || 0);

    setShowCheckinModal(false);
    setShowCoachRecommendationModal(true);
    setCheckinStateSelection('');
  };

  const handleStartRecommendedSession = () => {
    setShowCoachRecommendationModal(false);
    setShowSessionModal(true);
    setSessionTimer(0);
    setIsSessionTimerRunning(true);
  };

  const handleFinishSession = () => {
    setIsSessionTimerRunning(false);
    setShowSessionFeedback(true);
  };

  const handleSaveSessionFeedback = () => {
    if (!sessionFeedbackInput) {
      alert('Por favor, informe seu estado final.');
      return;
    }
    
    // Register the session in history
    const completedSession = {
      ...currentSession,
      ended_at: new Date().toISOString(),
      completed: true,
      final_state: sessionFeedbackInput,
      duration: sessionTimer
    };

    // Update Dashboard (simulated locally)
    const newJournal = {
      id: `j-${Date.now()}`,
      data: new Date().toISOString().split('T')[0],
      energia: completedSession.initial_state === 'Letargia' ? 4 : 8,
      confianca: 7,
      clareza: 8,
      presenca: 9,
      motivacao: 8,
      ansiedade: completedSession.initial_state === 'Hipervigilância' ? 8 : 4,
      recuperacao: completedSession.initial_state === 'Fadiga' ? 4 : 8,
      comoEstouHoje: `Sessão Concluída: ${completedSession.recommended_activation}. Estado inicial: ${completedSession.initial_state}. Feedback final: ${completedSession.final_state}. Duração: ${completedSession.duration}s.`
    };

    setJournals(prev => [newJournal, ...prev]);
    
    setSessionHistory(prev => [completedSession, ...prev]);

    // Also add to Protocols list
    const newProtocol = {
      id: `p-u-${Date.now()}`,
      protocoloTipo: completedSession.recommended_activation as any,
      data: new Date().toISOString(),
      duracaoMinutos: Math.ceil(completedSession.duration / 60),
      focoAntes: 5,
      focoDepois: 9,
      impactoEmocional: completedSession.final_state
    };
    
    setProtocols(prev => [newProtocol, ...prev]);

    setShowSessionFeedback(false);
    setShowSessionModal(false);
    setCurrentSession(null);
    setSessionFeedbackInput('');
    alert('Ativação registrada com sucesso no ecossistema O.N.D.A.!');
  };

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

        {/* PROFILE SIMULATOR SWITCHER - ONLY FOR GUESTS / SIMULATIONS */}
        {(currentUser && (currentUser.email === 'guest@guigui.com' || currentUser.id.includes('simulated') || !supabaseStatus?.active)) && (
          <div className="flex items-center gap-2 bg-slate-900/90 p-1 rounded-xl border border-white/5" id="user-role-switcher">
            <button 
              id="role-switch-athlete"
              onClick={() => { setCurrentRole('atleta'); setActiveTab('dashboard'); }} 
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${currentRole === 'atleta' ? 'bg-cyan-500 text-slate-950 font-bold shadow-md shadow-cyan-500/20' : 'text-slate-400 hover:text-white'}`}
            >
              Atleta (Guigui)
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
        )}

        {/* STATUS STICKER */}
        <div className="flex items-center gap-4 text-xs font-mono">
          <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
            <span>NÚCLEO ATIVO UTC-3</span>
          </div>
          <div className="text-slate-400 hidden xl:block">
            {currentRole === 'atleta' ? (
              <>Atleta: <strong className="text-slate-200">{athlete?.nome || 'Wiggolly Dantas'}</strong></>
            ) : currentRole === 'coach' ? (
              <>Mentor: <strong className="text-indigo-400">{currentUser?.nome || 'Frederico Camargo'}</strong> {selectedAthleteId && <span className="text-slate-500 font-sans ml-1 text-[11px]">(Atleta: <strong className="text-slate-300">{athlete?.nome}</strong>)</span>}</>
            ) : (
              <>Diretor: <strong className="text-blue-400">{currentUser?.nome || 'Frederico Camargo'}</strong></>
            )}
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
            {/* INÍCIO: SUÍTE SENSÍVEL AO PAPEL */}
            {currentRole === 'coach' && (
              <>
                <div className="text-[10px] text-indigo-400 font-mono tracking-wider px-3 mb-1 uppercase font-bold flex items-center gap-1.5 animate-fade-in">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
                  <span>Área do Mentor</span>
                </div>
                <button 
                  id="tab-btn-coach-suite"
                  onClick={() => { setActiveTab('coach-suite'); }} 
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-left cursor-pointer ${activeTab === 'coach-suite' ? 'bg-indigo-500/10 text-indigo-400 border-l-2 border-indigo-400 font-bold' : 'hover:bg-white/5'}`}
                >
                  <Users className="w-4 h-4" />
                  <span>Gerenciar Atletas</span>
                </button>
                <button 
                  id="tab-btn-coach-select-athlete"
                  onClick={() => { setShowCoachEntranceSelector(true); }} 
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-left mb-3 cursor-pointer text-slate-300 hover:bg-white/5"
                >
                  <RefreshCw className="w-4 h-4 text-cyan-400" />
                  <span>Sintonizar Atleta</span>
                </button>
              </>
            )}

            {currentRole === 'admin' && (
              <>
                <div className="text-[10px] text-blue-400 font-mono tracking-wider px-3 mb-1 uppercase font-bold flex items-center gap-1.5 animate-fade-in">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-450 animate-pulse" />
                  <span>SaaS Master</span>
                </div>
                <button 
                  id="tab-btn-admin-suite"
                  onClick={() => { setActiveTab('admin-suite'); }} 
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-left cursor-pointer ${activeTab === 'admin-suite' ? 'bg-blue-500/10 text-blue-400 border-l-2 border-blue-500 font-bold' : 'hover:bg-white/5'}`}
                >
                  <Database className="w-4 h-4" />
                  <span>Painel Administrativo</span>
                </button>
                <button 
                  id="tab-btn-coach-suite"
                  onClick={() => { setActiveTab('coach-suite'); }} 
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-left mb-3 cursor-pointer ${activeTab === 'coach-suite' ? 'bg-indigo-500/10 text-indigo-455 border-l-2 border-indigo-500 font-bold' : 'hover:bg-white/5'}`}
                >
                  <Users className="w-4 h-4" />
                  <span>Painel do Mentor</span>
                </button>
              </>
            )}

            {/* SEÇÃO: COCKPIT DO ATLETA DE ELITE o.n.d.a */}
            <div className="border-t border-white/5 my-2" />
            <div className="text-[10px] text-slate-500 font-mono tracking-wider px-3 mb-1 uppercase flex flex-col gap-1">
              <span>{currentRole === 'coach' ? 'Auditoria Somática' : 'Módulos do Atleta'}</span>
              {currentRole === 'coach' && athlete?.nome && (
                <span className="text-[9px] text-emerald-400 animate-pulse normal-case font-sans font-medium">Sintonizado: {athlete.nome}</span>
              )}
            </div>
            
            <button 
              id="tab-btn-dashboard"
              onClick={() => setActiveTab('dashboard')} 
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-left cursor-pointer ${activeTab === 'dashboard' ? 'bg-blue-500/10 text-cyan-400 border-l-2 border-cyan-400 font-bold' : 'hover:bg-white/5'} ${isAthleteTabBlocked ? 'opacity-30' : ''}`}
            >
              <Home className="w-4 h-4" />
              <span>Dashboard</span>
              {isAthleteTabBlocked && <Lock className="w-2.5 h-2.5 ml-auto text-slate-500" />}
            </button>

            <button 
              id="tab-btn-perfil"
              onClick={() => setActiveTab('perfil')} 
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-left cursor-pointer ${activeTab === 'perfil' ? 'bg-blue-500/10 text-cyan-400 border-l-2 border-cyan-400 font-bold' : 'hover:bg-white/5'} ${isAthleteTabBlocked ? 'opacity-30' : ''}`}
            >
              <User className="w-4 h-4" />
              <span>Perfil do Atleta</span>
              {isAthleteTabBlocked && <Lock className="w-2.5 h-2.5 ml-auto text-slate-500" />}
            </button>

            <button 
              id="tab-btn-diagnostico"
              onClick={() => setActiveTab('diagnostico')} 
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-left cursor-pointer ${activeTab === 'diagnostico' ? 'bg-blue-500/10 text-cyan-400 border-l-2 border-cyan-400 font-bold' : 'hover:bg-white/5'} ${isAthleteTabBlocked ? 'opacity-30' : ''}`}
            >
              <Sliders className="w-4 h-4" />
              <span>Diagnóstico O.N.D.A.</span>
              {isAthleteTabBlocked && <Lock className="w-2.5 h-2.5 ml-auto text-slate-500" />}
            </button>

            <button 
              id="tab-btn-diario"
              onClick={() => setActiveTab('diario')} 
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-left cursor-pointer ${activeTab === 'diario' ? 'bg-blue-500/10 text-cyan-400 border-l-2 border-cyan-400 font-bold' : 'hover:bg-white/5'} ${isAthleteTabBlocked ? 'opacity-30' : ''}`}
            >
              <FileText className="w-4 h-4" />
              <span>Diário de Bordo</span>
              {isAthleteTabBlocked && <Lock className="w-2.5 h-2.5 ml-auto text-slate-500" />}
            </button>

            <button 
              id="tab-btn-protocolos"
              onClick={() => setActiveTab('protocolos')} 
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-left cursor-pointer ${activeTab === 'protocolos' ? 'bg-blue-500/10 text-cyan-400 border-l-2 border-cyan-400 font-bold' : 'hover:bg-white/5'} ${isAthleteTabBlocked ? 'opacity-30' : ''}`}
            >
              <Brain className="w-4 h-4" />
              <span>Ativações</span>
              {isAthleteTabBlocked && <Lock className="w-2.5 h-2.5 ml-auto text-slate-500" />}
            </button>

            <button 
              id="tab-btn-temporada"
              onClick={() => setActiveTab('temporada')} 
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-left cursor-pointer ${activeTab === 'temporada' ? 'bg-blue-500/10 text-cyan-400 border-l-2 border-cyan-400 font-bold' : 'hover:bg-white/5'} ${isAthleteTabBlocked ? 'opacity-30' : ''}`}
            >
              <Calendar className="w-4 h-4" />
              <span>Calendário & Competições</span>
              {isAthleteTabBlocked && <Lock className="w-2.5 h-2.5 ml-auto text-slate-500" />}
            </button>

            <button 
              id="tab-btn-posevento"
              onClick={() => setActiveTab('posevento')} 
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-left cursor-pointer ${activeTab === 'posevento' ? 'bg-blue-500/10 text-cyan-400 border-l-2 border-cyan-400 font-bold' : 'hover:bg-white/5'} ${isAthleteTabBlocked ? 'opacity-30' : ''}`}
            >
              <Award className="w-4 h-4" />
              <span>Fechamento da Performance</span>
              {isAthleteTabBlocked && <Lock className="w-2.5 h-2.5 ml-auto text-slate-505" />}
            </button>

            <button 
              id="tab-btn-biblioteca"
              onClick={() => setActiveTab('biblioteca')} 
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-left cursor-pointer ${activeTab === 'biblioteca' ? 'bg-blue-500/10 text-cyan-400 border-l-2 border-cyan-400 font-bold' : 'hover:bg-white/5'} ${isAthleteTabBlocked ? 'opacity-30' : ''}`}
            >
              <BookOpen className="w-4 h-4" />
              <span>Biblioteca O.N.D.A.</span>
              {isAthleteTabBlocked && <Lock className="w-2.5 h-2.5 ml-auto text-slate-500" />}
            </button>

            <button 
              id="tab-btn-ajuda-ai"
              onClick={() => setActiveTab('onda-ai')} 
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-left cursor-pointer ${activeTab === 'onda-ai' ? 'relative bg-gradient-to-r from-cyan-950 to-blue-950 border border-cyan-500/20 text-cyan-300 font-semibold' : 'hover:bg-white/5'} ${isAthleteTabBlocked ? 'opacity-30' : ''}`}
            >
              <Sparkles className="w-4 h-4 text-cyan-400 animate-pulse" />
              <span>Coach O.N.D.A.</span>
              <span className="absolute right-2 text-[8px] bg-cyan-400 text-slate-900 font-mono font-bold px-1 rounded">PRO</span>
              {isAthleteTabBlocked && <Lock className="w-2.5 h-2.5 ml-auto text-slate-500" />}
            </button>

            <div className="border-t border-white/5 my-3" />
            <div className="text-[10px] text-slate-500 font-mono tracking-wider px-3 mb-1 uppercase">Saber Mais</div>

            <button 
              id="tab-btn-blueprint"
              onClick={() => setActiveTab('blueprint')} 
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-left cursor-pointer ${activeTab === 'blueprint' ? 'bg-zinc-800 text-amber-450 border-l-2 border-amber-400 font-bold' : 'hover:bg-white/5'}`}
            >
              <Layers className="w-4 h-4 text-amber-400" />
              <span>Arquitetura & Documentação</span>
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
                {isAthleteTabBlocked ? (
                  <div className="flex flex-col items-center justify-center p-12 text-center bg-[#090f1d] rounded-2xl border border-white/5 space-y-6 max-w-2xl mx-auto my-12 animate-fade-in" id="blocked-cockpit-panel">
                    <div className="w-16 h-16 rounded-full bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center animate-pulse">
                      <Lock className="w-8 h-8 text-indigo-400" />
                    </div>
                    <div className="space-y-2">
                      <h3 className="text-lg font-bold text-white uppercase tracking-wider">Sintonização do Cockpit Requerida</h3>
                      <p className="text-xs text-slate-400 leading-relaxed text-center">
                        Sua sessão de <strong>Mentor O.N.D.A.</strong> está ativa, mas no momento não há nenhum atleta de elite sintonizado neste Painel de Performance.
                      </p>
                    </div>
                    <div className="p-4 bg-slate-950 rounded-xl border border-white/5 w-full text-xs text-slate-400 flex flex-col gap-2.5 text-left font-sans">
                      <span className="font-bold text-indigo-300 block">Como sintonizar o atleta de elite:</span>
                      <p>1. Acesse a aba <strong className="text-white">"Painel do Mentor"</strong> no menu lateral.</p>
                      <p>2. Localize o respectivo atleta de alto rendimento sob sua tutela.</p>
                      <p>3. Clique em <strong className="text-indigo-400">"Sintonizar Cockpit"</strong> para carregar todas as biometrias, diários emocionais e prontuários do atleta.</p>
                    </div>
                    <button
                      onClick={() => setActiveTab('coach-suite')}
                      className="bg-indigo-650 hover:bg-indigo-650/90 active:scale-[0.98] text-white font-bold px-6 py-3 rounded-xl text-xs transition cursor-pointer font-sans uppercase tracking-wider block w-full sm:w-auto"
                    >
                      Abrir Painel do Mentor
                    </button>
                  </div>
                ) : (
                  <>
                    {/* ========================================================
                        TAB: DASHBOARD
                        ======================================================== */}
                    {activeTab === 'dashboard' && (
                      <div className="space-y-6" id="dashboard-container">
                        {(() => {
                          const lastSession = sessionHistory[0];
                          
                          // Metricas
                          const totalSessions = sessionHistory.length;
                          const avgDuration = totalSessions > 0 ? (sessionHistory.reduce((acc, curr) => acc + (curr.duration || 0), 0) / totalSessions / 60).toFixed(1) : 0;
                          
                          // Chart Data - Frequencia de Ativacoes
                          const activationsCount = sessionHistory.reduce((acc, curr) => {
                            acc[curr.activation_executed] = (acc[curr.activation_executed] || 0) + 1;
                            return acc;
                          }, {} as Record<string, number>);
                          const chartDataActivations = Object.keys(activationsCount).map(k => ({ name: k, value: activationsCount[k] }));

                          // Chart Data - Distribuição de Estados
                          const statesCount = sessionHistory.reduce((acc, curr) => {
                            acc[curr.initial_state] = (acc[curr.initial_state] || 0) + 1;
                            return acc;
                          }, {} as Record<string, number>);
                          const chartDataStates = Object.keys(statesCount).map(k => ({ name: k, value: statesCount[k] }));

                          // COLORS for pie chart
                          const COLORS = ['#06b6d4', '#10b981', '#f59e0b', '#f43f5e', '#8b5cf6'];

                          // Recomendações
                          let recommendationMessage = "Você ainda não realizou sessões.";
                          if (totalSessions > 0) {
                            if (chartDataActivations.length > 0) {
                              const topAct = [...chartDataActivations].sort((a,b) => b.value - a.value)[0];
                              recommendationMessage = `A Ativação ${topAct.name} foi utilizada com maior frequência recentemente. Você está mantendo um padrão consistente de monitoramento.`;
                            }
                          }

                          return (
                            <>
                              {/* Header & Check-in Rápido */}
                              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                                <div className="lg:col-span-8 bg-gradient-to-r from-[#071329] to-[#040914] p-6 rounded-2xl border border-white/5 flex flex-col justify-between">
                                  <div>
                                    <h2 className="text-2xl font-bold font-sans text-white mb-2">
                                      Painel Operacional O.N.D.A.
                                    </h2>
                                    <p className="text-sm text-slate-400 max-w-xl">
                                      Acompanhe sua evolução e histórico de sessões. 
                                      Seus dados recentes indicam: <span className="text-cyan-400">{recommendationMessage}</span>
                                    </p>
                                  </div>

                                  {lastSession && (
                                    <div className="mt-6 flex flex-wrap gap-4">
                                      <div className="bg-slate-900/60 p-4 rounded-xl border border-white/5 flex-1 min-w-[200px]">
                                        <div className="text-[10px] text-slate-400 font-mono uppercase mb-1">Último Estado</div>
                                        <div className="text-lg font-bold text-white">{lastSession.initial_state}</div>
                                      </div>
                                      <div className="bg-slate-900/60 p-4 rounded-xl border border-white/5 flex-1 min-w-[200px]">
                                        <div className="text-[10px] text-slate-400 font-mono uppercase mb-1">Última Ativação</div>
                                        <div className="text-lg font-bold text-cyan-400">{lastSession.activation_executed}</div>
                                      </div>
                                      <div className="bg-slate-900/60 p-4 rounded-xl border border-white/5 flex-1 min-w-[200px]">
                                        <div className="text-[10px] text-slate-400 font-mono uppercase mb-1">Data/Hora</div>
                                        <div className="text-lg font-bold text-white">{new Date(lastSession.ended_at).toLocaleDateString()}</div>
                                      </div>
                                    </div>
                                  )}
                                </div>

                                <div className="lg:col-span-4 bg-gradient-to-br from-cyan-950/30 to-slate-900 border border-white/5 p-6 rounded-2xl flex flex-col justify-center text-center">
                                  <div className="flex justify-center mb-4">
                                    <div className="p-3 bg-cyan-500/20 rounded-full">
                                      <Clock className="w-6 h-6 text-cyan-400 animate-pulse" />
                                    </div>
                                  </div>
                                  <h4 className="text-md font-bold text-white mb-2">Qual o seu estado atual?</h4>
                                  <p className="text-xs text-slate-400 mb-6 leading-relaxed">Faça um check-in rápido para o Coach recomendar a intervenção ideal.</p>
                                  <button 
                                    onClick={() => setShowCheckinModal(true)} 
                                    className="w-full bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-xl py-3 text-xs transition cursor-pointer"
                                  >
                                    Iniciar Check-in O.N.D.A.
                                  </button>
                                </div>
                              </div>

                              {/* Indicadores de Evolução */}
                              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                <div className="bg-[#090f1d] p-4 rounded-xl border border-white/5 text-center">
                                  <div className="text-[10px] font-mono text-slate-500 uppercase tracking-widest mb-1">Total de Sessões</div>
                                  <div className="text-3xl font-bold text-white font-mono">{totalSessions}</div>
                                </div>
                                <div className="bg-[#090f1d] p-4 rounded-xl border border-white/5 text-center">
                                  <div className="text-[10px] font-mono text-slate-500 uppercase tracking-widest mb-1">Tempo Médio</div>
                                  <div className="text-3xl font-bold text-cyan-400 font-mono">{avgDuration} <span className="text-sm">min</span></div>
                                </div>
                                <div className="bg-[#090f1d] p-4 rounded-xl border border-white/5 text-center">
                                  <div className="text-[10px] font-mono text-slate-500 uppercase tracking-widest mb-1">Taxa de Conclusão</div>
                                  <div className="text-3xl font-bold text-emerald-400 font-mono">100<span className="text-sm">%</span></div>
                                </div>
                                <div className="bg-[#090f1d] p-4 rounded-xl border border-white/5 text-center">
                                  <div className="text-[10px] font-mono text-slate-500 uppercase tracking-widest mb-1">Sequência Atual</div>
                                  <div className="text-3xl font-bold text-amber-400 font-mono">3 <span className="text-sm">dias</span></div>
                                </div>
                              </div>

                              {/* Visualizações Gráficas */}
                              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                <div className="bg-[#090f1d] p-6 rounded-2xl border border-white/5">
                                  <h3 className="text-sm font-bold text-white mb-6 uppercase font-mono">Frequência das Ativações</h3>
                                  <div className="h-64 w-full">
                                    <ResponsiveContainer width="100%" height="100%">
                                      <BarChart data={chartDataActivations} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                                        <XAxis dataKey="name" stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} />
                                        <YAxis stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} />
                                        <RechartsTooltip 
                                          contentStyle={{ backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                                          itemStyle={{ color: '#fff', fontSize: '12px' }}
                                        />
                                        <Bar dataKey="value" fill="#06b6d4" radius={[4, 4, 0, 0]} barSize={40} />
                                      </BarChart>
                                    </ResponsiveContainer>
                                  </div>
                                </div>

                                <div className="bg-[#090f1d] p-6 rounded-2xl border border-white/5">
                                  <h3 className="text-sm font-bold text-white mb-6 uppercase font-mono">Distribuição dos Estados</h3>
                                  <div className="h-64 w-full flex flex-col sm:flex-row items-center">
                                    <div className="flex-1 w-full h-full min-h-[200px]">
                                      <ResponsiveContainer width="100%" height="100%">
                                        <PieChart>
                                          <Pie
                                            data={chartDataStates}
                                            cx="50%"
                                            cy="50%"
                                            innerRadius={50}
                                            outerRadius={70}
                                            paddingAngle={5}
                                            dataKey="value"
                                            stroke="none"
                                          >
                                            {chartDataStates.map((entry, index) => (
                                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                            ))}
                                          </Pie>
                                          <RechartsTooltip 
                                            contentStyle={{ backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                                            itemStyle={{ color: '#fff', fontSize: '12px' }}
                                          />
                                        </PieChart>
                                      </ResponsiveContainer>
                                    </div>
                                    <div className="w-full sm:w-auto mt-4 sm:mt-0 flex flex-col justify-center gap-3 pl-0 sm:pl-4">
                                      {chartDataStates.map((entry, index) => (
                                        <div key={index} className="flex items-center gap-2 text-xs text-slate-400">
                                          <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: COLORS[index % COLORS.length] }}></div>
                                          <span className="truncate max-w-[120px]" title={entry.name}>{entry.name}</span>
                                          <span className="font-mono text-white ml-auto">{entry.value}</span>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                </div>
                              </div>

                              {/* Histórico de Sessões */}
                              <div className="bg-[#090f1d] rounded-2xl border border-white/5 overflow-hidden">
                                <div className="p-6 border-b border-white/5 flex flex-wrap justify-between items-center gap-4">
                                  <h3 className="text-sm font-bold text-white uppercase font-mono">Histórico de Sessões</h3>
                                  <button onClick={() => {
                                      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(sessionHistory));
                                      const downloadAnchorNode = document.createElement('a');
                                      downloadAnchorNode.setAttribute("href",     dataStr);
                                      downloadAnchorNode.setAttribute("download", "historico_sessoes_onda.json");
                                      document.body.appendChild(downloadAnchorNode);
                                      downloadAnchorNode.click();
                                      downloadAnchorNode.remove();
                                    }}
                                    className="text-xs bg-slate-900 border border-white/10 text-slate-300 px-4 py-2 rounded-lg hover:bg-slate-800 hover:text-white transition cursor-pointer flex items-center gap-2"
                                  >
                                    <Database className="w-3.5 h-3.5" /> Exportar Dados
                                  </button>
                                </div>
                                <div className="overflow-x-auto">
                                  <table className="w-full text-left border-collapse min-w-[600px]">
                                    <thead>
                                      <tr className="bg-slate-900/50">
                                        <th className="p-4 text-[10px] font-mono text-slate-500 uppercase tracking-wider">Data</th>
                                        <th className="p-4 text-[10px] font-mono text-slate-500 uppercase tracking-wider">Estado Inicial</th>
                                        <th className="p-4 text-[10px] font-mono text-slate-500 uppercase tracking-wider">Ativação Realizada</th>
                                        <th className="p-4 text-[10px] font-mono text-slate-500 uppercase tracking-wider">Duração</th>
                                        <th className="p-4 text-[10px] font-mono text-slate-500 uppercase tracking-wider">Feedback Final</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-white/5">
                                      {sessionHistory.map((sess, idx) => (
                                        <tr key={idx} className="hover:bg-white/[0.02] transition">
                                          <td className="p-4 text-xs text-slate-300 font-mono whitespace-nowrap">
                                            {new Date(sess.started_at).toLocaleString()}
                                          </td>
                                          <td className="p-4 text-xs font-semibold text-white whitespace-nowrap">
                                            {sess.initial_state}
                                          </td>
                                          <td className="p-4 text-xs whitespace-nowrap">
                                            <span className="bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 px-2 py-1 rounded font-mono">
                                              {sess.activation_executed}
                                            </span>
                                          </td>
                                          <td className="p-4 text-xs text-slate-400 font-mono whitespace-nowrap">
                                            {Math.floor(sess.duration / 60)}m {String(sess.duration % 60).padStart(2, '0')}s
                                          </td>
                                          <td className="p-4 text-xs text-emerald-400 italic">
                                            "{sess.final_state}"
                                          </td>
                                        </tr>
                                      ))}
                                      {sessionHistory.length === 0 && (
                                        <tr>
                                          <td colSpan={5} className="p-8 text-center text-slate-500 text-sm">
                                            Nenhuma sessão registrada.
                                          </td>
                                        </tr>
                                      )}
                                    </tbody>
                                  </table>
                                </div>
                              </div>
                            </>
                          );
                        })()}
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
                        <h3 className="text-md font-bold text-white flex items-center gap-2">
                          <Activity className="w-5 h-5 text-cyan-400" /> DIAGNÓSTICO O.N.D.A.
                        </h3>
                        <p className="text-xs text-slate-400">
                          Sintonize o mapa neuroemocional calibrado para Wiggolly Dantas. Avalie cada dimensão de 0 a 10 sob a tutela de Frederico Camargo.
                        </p>
                      </div>

                      <div className="space-y-6">
                        {[
                          {
                            pilar: 'PILAR 1 — REGULAÇÃO EMOCIONAL COMPETITIVA',
                            foco: 'Corrigir a latência pós-erro ("não se remoer na água", neutralizar frustrações e ansiedade cortical).',
                            dims: [
                              { key: 'recuperacao', name: 'Recuperação Emocional (Latência pós-Erro)', desc: 'Velocidade de descompressão e reconexão imediata após falhas ou notas adversas.' },
                              { key: 'clareza', name: 'Clareza Mental e Diálogo Interno', desc: 'Substituição da autocrítica desordenada por foco puramente pragmático na mecânica mar.' }
                            ]
                          },
                          {
                            pilar: 'PILAR 2 — ACESSO AO ESTADO DE FLOW',
                            foco: 'Ativação consciente do transe competitivo: certeza absoluta, visão periférica expandida, calmaria extrema.',
                            dims: [
                              { key: 'flow', name: 'Acesso ao Flow', desc: 'Sensação de inevitabilidade e fluidez na leitura das séries, sem focar no relógio.' },
                              { key: 'presenca', name: 'Foco de Presença', desc: 'Ancoragem corporal absoluta no instante imediato na rampa e rito pré-bateria.' }
                            ]
                          },
                          {
                            pilar: 'PILAR 3 — PERFORMANCE SOB PRESSÃO',
                            foco: 'Blindar a mente contra impactos de contexto (julgamento, torcida, placard ou adversários de renome).',
                            dims: [
                              { key: 'pressao', name: 'Gerenciamento de Pressão e Contexto', desc: 'Resiliência sob mares inconsistentes, flat, prioridade alheia e expectativa externa.' },
                              { key: 'autoconfianca', name: 'Autoconfiança Técnica e Decisão', desc: 'Incorpore a convicção de atacar a junção pesada sem recuo inconsciente do ombro.' }
                            ]
                          },
                          {
                            pilar: 'PILAR 4 — IDENTIDADE DO ATLETA',
                            foco: 'O chamado profundo existencial, propósito maior (Fé/Dedicatória) e ressignificar o pós-carreira.',
                            dims: [
                              { key: 'identidade', name: 'Identidade Competitiva Segura', desc: 'Confiança profunda de que o nível de CT já existe e habita seu íntimo.' },
                              { key: 'legado', name: 'Legado & Missão de Vida', desc: 'Força espiritual de correr por sua filha Alessa e sua avó Albertina, anulando o medo.' }
                            ]
                          },
                          {
                            pilar: 'PILAR 5 — ECOLOGIA DE PERFORMANCE',
                            foco: 'Manter a coerência do "Ecossistema Competitivo" (sono, alimentação, conversas saudáveis e rituais).',
                            dims: [
                              { key: 'ecologia', name: 'Ecossistema de Performance', desc: 'Blindagem de círculo íntimo contra dispersões de bastidores ou ansiedade externa.' },
                              { key: 'motivacao', name: 'Motivação de Retorno à Elite', desc: 'Anseio puro e persistência direcionada ao Challenger Series rumo ao corte final.' }
                            ]
                          }
                        ].map((pilarGroup, pIdx) => (
                          <div key={pIdx} className="p-4 bg-slate-900/40 rounded-xl border border-white/5 space-y-3">
                            <div className="border-b border-white/5 pb-2">
                              <span className="text-[11px] font-mono font-bold tracking-wider text-cyan-400 block">{pilarGroup.pilar}</span>
                              <span className="text-[10px] text-slate-500 block leading-tight mt-0.5">{pilarGroup.foco}</span>
                            </div>
                            <div className="space-y-3">
                              {pilarGroup.dims.map((dim, i) => (
                                <div key={i} className="p-3 bg-slate-950 rounded-xl border border-white/5 space-y-2">
                                  <div className="flex justify-between items-center text-xs">
                                    <div>
                                      <span className="font-bold text-slate-200">{dim.name}</span>
                                      <span className="text-[10px] text-slate-500 block leading-tight mt-0.5">{dim.desc}</span>
                                    </div>
                                    <span className="text-cyan-400 font-mono font-bold text-xs bg-cyan-950/40 px-2 py-0.5 rounded border border-cyan-500/10 shrink-0">
                                      {Number(newDiagnosticRes[dim.key as keyof DiagnosticoScore]).toFixed(1)} / 10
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
                          </div>
                        ))}
                      </div>

                      <button 
                        id="save-diagnostic-btn"
                        onClick={handleSaveDiagnostic}
                        className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:opacity-90 text-slate-950 font-bold font-sans py-3 rounded-xl text-xs transition cursor-pointer"
                      >
                        Recalcular Mapa de Calor e Salvar Resultados na Nuvem ONDA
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
                        <h3 className="text-md font-bold text-white">DIÁRIO DE BORDO EMOCIONAL</h3>
                        <p className="text-xs text-slate-400">Avalie os parâmetros do seu córtex pré-frontal hoje para que o Coach O.N.D.A. preveja as tendências adaptativas.</p>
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
                  <div className="space-y-8" id="protocols-container">
                    
                    {/* List of active protocols list */}
                    <div className="space-y-4">
                      <div className="p-4 bg-[#090f1d] rounded-xl border border-white/5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                        <div>
                          <h3 className="text-sm font-bold text-white mb-2">ATIVAÇÕES O.N.D.A.</h3>
                          <p className="text-xs text-slate-400">Intervenções neurofisiológicas para modulação de estados e prontidão.</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                        {Object.values(activationsLibrary).map((config) => (
                          <div 
                            key={config.id} 
                            className="p-6 rounded-2xl bg-[#090f1d] border border-white/5 hover:border-cyan-500/30 transition-all flex flex-col justify-between"
                          >
                            <div>
                              <div className="text-[10px] text-cyan-500 font-mono mb-2 uppercase tracking-widest">{config.code} • {config.category}</div>
                              <h4 className="text-lg font-bold tracking-tight text-white mb-2">{config.name}</h4>
                              <div className="inline-block bg-slate-800 text-slate-300 text-[10px] px-2 py-1 rounded-full mb-3 uppercase tracking-wider">
                                {config.transition}
                              </div>
                              <p className="text-xs text-slate-400 mt-2 leading-relaxed">{config.objective}</p>
                            </div>
                            
                            <div className="mt-8 flex items-center justify-between border-t border-white/5 pt-4">
                              <div className="text-xs text-slate-500 flex items-center gap-1 font-mono">
                                <Clock className="w-3.5 h-3.5" /> {config.estimatedTimeMin} MIN
                              </div>
                              <button 
                                onClick={() => {
                                  // Directly launch activation
                                  const session: any = {
                                    session_id: `sess-${Date.now()}`,
                                    athlete_id: athlete?.id || 'simulated-medina',
                                    started_at: new Date().toISOString(),
                                    ended_at: null,
                                    initial_state: 'Livre',
                                    recommended_activation: config.id,
                                    activation_executed: config.id,
                                    completed: false,
                                    final_state: '',
                                    feedback: '',
                                    metadata: { source: 'library' }
                                  };
                                  setCurrentSession(session);
                                  setActiveActivationConfig(config);
                                  setActivationStepIndex(0);
                                  setActivationStepTimeLeft(config?.steps[0]?.durationSeconds || 0);
                                  setShowSessionModal(true);
                                  setSessionTimer(0);
                                  setIsSessionTimerRunning(true);
                                }}
                                className="bg-white text-slate-950 hover:bg-cyan-400 hover:text-slate-950 text-xs font-bold font-sans py-2 px-4 rounded-xl flex items-center justify-center gap-1 transition"
                              >
                                <Play className="w-3.5 h-3.5 fill-current" /> Iniciar Sessão
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                    
                    {/* Historic list */}
                    {protocols.length > 0 && (
                      <div className="mt-8 pt-8 border-t border-white/5">
                        <h4 className="text-xs font-mono font-bold text-slate-400 uppercase tracking-widest mb-4">HISTÓRICO DE ATIVAÇÕES</h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                          {protocols.map((use) => (
                            <div key={use.id} className="p-4 bg-slate-900/50 rounded-xl border border-white/5 text-[11px] space-y-2">
                              <div className="flex justify-between items-center font-bold">
                                <span className="text-cyan-400 font-mono">#{use.protocoloTipo}</span>
                                <span className="text-slate-500 text-[10px] font-mono">
                                  {new Date(use.data).toLocaleDateString()}
                                </span>
                              </div>
                              <div className="text-slate-300 flex justify-between">
                                <span>Duração: {use.duracaoMinutos} min</span>
                              </div>
                              <div className="text-emerald-400 italic font-mono pt-2 border-t border-white/5">"{use.impactoEmocional}"</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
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
                        <h3 className="text-md font-bold text-white">FECHAMENTO DA PERFORMANCE</h3>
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
                            <h3 className="text-sm font-bold text-white">Coach O.N.D.A. - Mentor de Elite</h3>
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
                              <span>IA Coach O.N.D.A. está estimulando o cerebelo...</span>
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
                            placeholder="Perguntar ao Coach O.N.D.A...." 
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
                {/* ========================================================
                    TAB: COACH SUITE (ÁREA DO MENTOR)
                    ======================================================== */}
                {activeTab === 'coach-suite' && (
                  <div className="space-y-6" id="coach-suite-container">
                    
                    <div className="bg-[#090f1d] p-6 rounded-2xl border border-white/5 flex flex-wrap justify-between items-center gap-4">
                      <div>
                        <h3 className="text-md font-bold text-white text-lg flex items-center gap-2">
                          <Users className="w-5 h-5 text-indigo-400" /> SUÍTE TÁTICA E CLÍNICA DE MENTORES O.N.D.A.
                        </h3>
                        <p className="text-xs text-slate-400 mt-1">
                          Gerencie os atletas de elite sob sua tutela, cadastre novos perfis completos e analise as métricas de performance integradas.
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => {
                            // Find active mentor or select the first one as default
                            const mId = mentorsList[0]?.id || 'mentor-1';
                            setNewAthleteForm(prev => ({ ...prev, mentorId: mId }));
                            setShowAthleteModal(true);
                          }}
                          className="bg-indigo-600 hover:bg-indigo-500 font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-2 transition cursor-pointer text-white"
                        >
                          <Plus className="w-4 h-4" />
                          <span>Cadastrar Novo Atleta</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                      {/* Athlete database list */}
                      <div className="lg:col-span-8 bg-[#090f1d] p-6 rounded-2xl border border-white/5 space-y-4 font-sans">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-bold font-mono text-slate-400 uppercase tracking-widest">Atletas Supervisionados por Você</h4>
                          <span className="text-[10px] bg-slate-800 text-slate-300 font-bold px-2 py-1 rounded font-mono">
                            Total: {athletesList.length} Atletas
                          </span>
                        </div>
                        
                        <div className="space-y-3">
                          {athletesList.length === 0 ? (
                            <div className="p-8 text-center bg-slate-950/40 rounded-xl border border-dashed border-white/5 text-slate-500 text-xs">
                              Nenhum atleta cadastrado. Use o botão acima para adicionar um atleta corporificado com todos os dados.
                            </div>
                          ) : (
                            athletesList.map((a) => {
                              const isActive = selectedAthleteId === a.id;
                              return (
                                <div 
                                  key={a.id} 
                                  className={`p-4 rounded-xl border transition-all flex flex-wrap justify-between items-center gap-4 ${
                                    isActive 
                                      ? 'bg-indigo-950/40 border-indigo-500/55 shadow-lg shadow-indigo-500/5' 
                                      : 'bg-slate-950 hover:bg-slate-900 border-white/5'
                                  }`}
                                >
                                  <div className="flex items-center gap-3">
                                    <div className="relative">
                                      <img src={a.fotoUrl} className="w-12 h-12 rounded-lg object-cover" alt="" />
                                      {isActive && (
                                        <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-500 border border-[#090f1d] flex items-center justify-center" title="Atleta Ativo no Workspace">
                                          <Check className="w-2 h-2 text-white stroke-[4]" />
                                        </span>
                                      )}
                                    </div>
                                    <div>
                                      <div className="flex items-center gap-2 text-left">
                                        <h4 className="text-sm font-bold text-white">{a.nome}</h4>
                                        <span className="text-[10px] bg-indigo-900/40 text-indigo-300 font-mono px-1.5 py-0.5 rounded">
                                          {a.rankingAtual || 'World Class'}
                                        </span>
                                      </div>
                                      <p className="text-xs text-lime-400 font-mono mt-0.5 text-left">{a.modalidade}</p>
                                      <div className="text-[10px] text-slate-500 flex items-center gap-1 mt-1 truncate max-w-xs sm:max-w-md">
                                        <span className="font-semibold text-slate-400">Objetivo:</span> {a.objetivoPrincipal}
                                      </div>
                                    </div>
                                  </div>
                                  
                                  <div className="flex items-center gap-2">
                                    <button
                                      onClick={() => selectAthleteContext(a.id)}
                                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
                                        isActive 
                                          ? 'bg-emerald-500/20 text-emerald-300 pointer-events-none' 
                                          : 'bg-slate-800 hover:bg-slate-700 text-white cursor-pointer'
                                      }`}
                                    >
                                      {isActive ? 'Monitorando' : 'Monitorar'}
                                    </button>
                                    <button
                                      onClick={() => handleDeleteAthlete(a.id)}
                                      className="p-1.5 bg-red-950/30 hover:bg-red-950/80 border border-red-500/10 text-red-400 hover:text-red-300 rounded-lg text-xs transition cursor-pointer"
                                      title="Excluir Atleta"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>

                        {/* Extra informational context */}
                        <div className="p-4 bg-indigo-950/20 rounded-xl border border-indigo-500/10 text-[11px] text-slate-400 leading-relaxed space-y-1.5 text-left">
                          <span className="font-bold text-indigo-400 flex items-center gap-1">
                            <Info className="w-3.5 h-3.5" /> DICA DO SISTEMA DE TRABALHO
                          </span>
                          <p>
                            Ao clicar em <strong>"Monitorar"</strong>, o cockpit do O.N.D.A. carrega a matriz cognitiva e dados exclusivos deste atleta no Workspace Central. Todas as biometrias, logbooks diários e eventos mostrados no painel principal serão atualizados no contexto dele.
                          </p>
                        </div>

                        {/* 📈 DIAGNÓSTICO DE EVOLUÇÃO, DIÁRIOS & PROTOCOLO DO ATLETA CLÍNICO */}
                        {(() => {
                          if (!athlete) return (
                            <div className="p-6 rounded-2xl bg-slate-950 border border-white/5 border-dashed text-center text-slate-500 text-xs text-left font-sans mt-6">
                              Selecione um atleta acima e clique em <strong>"Monitorar"</strong> para visualizar a evolução neural integrada, logbooks e frequência de treinos diários.
                            </div>
                          );
                          
                          const todayStr = '2026-06-09';
                          const realToday = new Date().toISOString().split('T')[0];
                          const fezDiarioHoje = journals.some(j => j.data === todayStr || j.data === realToday);
                          const usouProtocoloHoje = protocols.some(p => p.data === todayStr || p.data === realToday);
                          
                          // Calcular médias emocionais
                          const numJournals = journals.length;
                          const avgEnergia = numJournals > 0 ? (journals.reduce((sum, j) => sum + j.energia, 0) / numJournals).toFixed(1) : '0';
                          const avgConfiança = numJournals > 0 ? (journals.reduce((sum, j) => sum + j.confianca, 0) / numJournals).toFixed(1) : '0';
                          const avgAnsiedade = numJournals > 0 ? (journals.reduce((sum, j) => sum + j.ansiedade, 0) / numJournals).toFixed(1) : '0';

                          return (
                            <div className="mt-6 bg-[#000000]/30 p-6 rounded-2xl border border-white/5 space-y-6 text-left font-sans" id="painel-evolutivo-coach">
                              <div className="flex items-center justify-between border-b border-white/5 pb-4">
                                <div className="text-left">
                                  <h4 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                                    <TrendingUp className="w-4 h-4 text-emerald-400" /> Cockpit Evolutivo Integrado
                                  </h4>
                                  <p className="text-[11px] text-slate-500 mt-0.5 leading-normal">
                                    Acompanhamento clínico da aderência técnica, lesões e oscilações emocionais de: <strong className="text-indigo-400 font-semibold">{athlete.nome}</strong>.
                                  </p>
                                </div>
                                <span className="text-[10px] bg-emerald-500/10 text-emerald-400 font-bold px-2.5 py-1 rounded-full font-mono flex-shrink-0">
                                  Atleta Monitorado
                                </span>
                              </div>

                              {/* 1. Status das Rotinas de Hoje */}
                              <div className="space-y-2 text-left">
                                <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest block font-bold">Rotinas de Hoje ({todayStr})</span>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                  {/* Diario de Logbook status */}
                                  <div className={`p-4 rounded-xl border flex items-center justify-between ${
                                    fezDiarioHoje 
                                      ? 'bg-emerald-950/20 border-emerald-500/30' 
                                      : 'bg-slate-950 border-white/5'
                                  }`}>
                                    <div className="space-y-1">
                                      <span className="text-[10px] font-mono text-slate-500 block uppercase">Check-In Diário</span>
                                      <span className={`text-xs font-bold leading-normal block ${fezDiarioHoje ? 'text-emerald-400' : 'text-amber-400'}`}>
                                        {fezDiarioHoje ? '✓ Cadastrado hoje' : '⚠ Sem check-in de hoje'}
                                      </span>
                                    </div>
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${fezDiarioHoje ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/20' : 'bg-slate-900 border border-white/10 text-slate-500'}`}>
                                      {fezDiarioHoje ? '100' : '0'}%
                                    </div>
                                  </div>

                                  {/* Protocolo Mental status */}
                                  <div className={`p-4 rounded-xl border flex items-center justify-between ${
                                    usouProtocoloHoje 
                                      ? 'bg-emerald-950/20 border-emerald-500/30' 
                                      : 'bg-slate-950 border-white/5'
                                  }`}>
                                    <div className="space-y-1">
                                      <span className="text-[10px] font-mono text-slate-500 block uppercase">Protocolo Respiratório</span>
                                      <span className={`text-xs font-bold leading-normal block ${usouProtocoloHoje ? 'text-emerald-400' : 'text-amber-400'}`}>
                                        {usouProtocoloHoje ? '✓ Executado hoje' : '⚠ Sem prática hoje'}
                                      </span>
                                    </div>
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${usouProtocoloHoje ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/20' : 'bg-slate-900 border border-white/10 text-slate-500'}`}>
                                      {usouProtocoloHoje ? '100' : '0'}%
                                    </div>
                                  </div>
                                </div>
                              </div>

                              {/* 2. Médias Emocionais e Fidelidade */}
                              <div className="grid grid-cols-3 gap-2 bg-slate-950/70 p-4 rounded-xl border border-white/5 text-left">
                                <div className="space-y-1">
                                  <span className="text-[9px] font-mono text-slate-500 uppercase block font-bold">Dias Preenchidos</span>
                                  <span className="text-base font-mono font-bold text-cyan-400 block">{numJournals} registros</span>
                                </div>
                                <div className="space-y-1 border-x border-white/5 px-2">
                                  <span className="text-[9px] font-mono text-slate-500 uppercase block font-bold">Confiança Média</span>
                                  <span className="text-base font-mono font-bold text-amber-400 block">{avgConfiança}/10</span>
                                </div>
                                <div className="space-y-1 pl-2">
                                  <span className="text-[9px] font-mono text-slate-500 uppercase block font-bold">Ansiedade Média</span>
                                  <span className="text-base font-mono font-bold text-red-400 block">{avgAnsiedade}/10</span>
                                </div>
                              </div>

                              {/* 3. Gráfico de Evolução Neural de Prontidão */}
                              {numJournals > 0 && (
                                <div className="space-y-2 text-left">
                                  <span className="text-[10px] font-mono text-slate-500 uppercase block tracking-widest font-bold">Flutuação de Ansiedade vs. Autoconfiança</span>
                                  <div className="bg-slate-950 p-4 rounded-xl border border-white/5 space-y-3">
                                    <div className="h-28 flex items-end justify-between gap-1 pt-4 border-b border-white/5 relative">
                                      <div className="absolute left-0 top-0 text-[8px] font-mono text-slate-600">10 (Máx)</div>
                                      <div className="absolute left-0 bottom-1 text-[8px] font-mono text-slate-600">0</div>
                                      
                                      {journals.slice(-6).map((j, idx) => {
                                        const hConfidence = (Math.max(0.5, Math.min(10, j.confianca)) * 10) + '%';
                                        const hAnxiety = (Math.max(0.5, Math.min(10, j.ansiedade)) * 10) + '%';
                                        return (
                                          <div key={idx} className="flex-1 flex flex-col items-center group relative">
                                            <div className="absolute bottom-12 bg-slate-900 border border-indigo-500/30 text-[9px] p-2 rounded shadow-2xl opacity-0 group-hover:opacity-100 transition-all pointer-events-none z-10 w-28 text-left space-y-0.5">
                                              <p className="font-bold text-white font-mono text-[8px]">{j.data}</p>
                                              <p className="text-cyan-400">Confiança: <span className="font-bold">{j.confianca}</span></p>
                                              <p className="text-red-400">Ansiedade: <span className="font-bold">{j.ansiedade}</span></p>
                                            </div>

                                            <div className="flex items-end gap-1 h-20 w-fit">
                                              {/* Barra Confiança (Cyan) */}
                                              <div 
                                                style={{ height: hConfidence }} 
                                                className="w-2 bg-cyan-400 rounded-t-sm"
                                              />
                                              {/* Barra Ansiedade (Red) */}
                                              <div 
                                                style={{ height: hAnxiety }} 
                                                className="w-2 bg-red-500 rounded-t-sm"
                                              />
                                            </div>
                                            
                                            <span className="text-[8px] text-slate-500 font-mono mt-1 w-10 truncate text-center">
                                              {j.data.substring(5)}
                                            </span>
                                          </div>
                                        );
                                      })}
                                    </div>
                                    <div className="flex flex-wrap justify-center items-center gap-4 text-[9px] font-mono pt-1">
                                      <div className="flex items-center gap-1">
                                        <span className="w-2 h-2 rounded bg-cyan-400 block" />
                                        <span className="text-slate-500">Autoconfiança</span>
                                      </div>
                                      <div className="flex items-center gap-1">
                                        <span className="w-2 h-2 rounded bg-red-500 block" />
                                        <span className="text-slate-500">Ansiedade de Mar</span>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              )}

                              {/* 4. Logs de Feedback Subjetivo do competidor */}
                              <div className="space-y-3 text-left">
                                <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest block font-bold">Anotações Reais de Logbook de Mar</span>
                                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                                  {journals.slice(0, 3).map((j, idx) => (
                                    <div key={j.id || idx} className="p-3 bg-slate-950/40 rounded-xl border border-white/5 space-y-1.5">
                                      <div className="flex justify-between items-center gap-2">
                                        <span className="text-[10px] text-indigo-400 font-mono font-bold bg-slate-900 border border-white/5 px-2 py-0.5 rounded">{j.data}</span>
                                        <div className="flex gap-2 text-[9px] font-mono">
                                          <span className="text-cyan-400">Energia: <strong className="text-white">{j.energia}</strong></span>
                                          <span className="text-amber-400">Confiança: <strong className="text-white">{j.confianca}</strong></span>
                                          <span className="text-red-400 font-bold">Ansiedade: <strong className="text-white">{j.ansiedade}</strong></span>
                                        </div>
                                      </div>
                                      <p className="text-xs text-slate-300 leading-relaxed italic">
                                        "{j.comoEstouHoje || 'Nenhum detalhe textual postado.'}"
                                      </p>
                                    </div>
                                  ))}
                                  {journals.length === 0 && (
                                    <div className="text-center text-xs text-slate-500 py-4">Sem diários relatados para o atleta ativo.</div>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })()}
                      </div>

                      {/* Diagnostic evaluations form direct trigger */}
                      <div className="lg:col-span-4 bg-[#090f1d] p-6 rounded-2xl border border-white/5 space-y-4">
                        <h4 className="text-xs font-bold font-mono text-slate-400 uppercase tracking-wider text-left font-mono">REGISTRAR ENCONTRO TÁTICO COGNITIVO</h4>
                        <p className="text-xs text-slate-400 leading-relaxed text-left">
                          Como coach clínico mental esportivo, registre as anotações evolutivas e as diretrizes clínicas de sua sessão com: <strong className="text-white">{athlete?.nome || 'Atleta Selecionado'}</strong>.
                        </p>

                        <div className="space-y-4">
                          <div>
                            <span className="text-[10px] font-mono text-slate-500 uppercase block mb-1 text-left">Métricas Prontidão</span>
                            <div className="grid grid-cols-2 gap-2 text-xs">
                              <div className="bg-slate-950 p-2 rounded border border-white/5 text-left">
                                <span className="text-slate-500 text-[10px] block">Flow Ativo</span>
                                <span className="font-bold font-mono text-cyan-400">{scores?.flow?.toFixed(1) || '8.0'}/10</span>
                              </div>
                              <div className="bg-slate-950 p-2 rounded border border-white/5 text-left">
                                <span className="text-slate-500 text-[10px] block">Recuperação</span>
                                <span className="font-bold font-mono text-emerald-400">{scores?.recuperacao?.toFixed(1) || '7.5'}/10</span>
                              </div>
                            </div>
                          </div>

                          <textarea 
                            rows={5}
                            placeholder="Anotações de bio-feedback: Calibramos que o medo residual de impacto em ondas de consequência associado ao Teahupo'o está controlado. Orientado o protocolo respiratório de calmaria com inspiração curta e retenção prolongada..." 
                            className="w-full bg-slate-950 border border-white/5 rounded-xl p-3 text-xs text-white placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                          />
                          <button 
                            id="save-clinical-note-btn"
                            onClick={() => alert(`Anotações clínicas do atleta ${athlete?.nome || 'Wiggolly Dantas'} foram integradas eletronicamente com os servidores de segurança da O.N.D.A.`)}
                            className="w-full bg-indigo-600 hover:bg-indigo-500 font-bold py-2.5 rounded-xl text-xs transition cursor-pointer text-white"
                          >
                            Salvar Evolução Médica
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
                    
                    <div className="bg-[#090f1d] p-6 rounded-2xl border border-white/5 flex flex-wrap justify-between items-center gap-4">
                      <div>
                        <h3 className="text-md font-bold text-white text-lg flex items-center gap-2">
                          <Database className="w-5 h-5 text-blue-400" /> PAINEL ADMINISTRATOR SAAS GLOBAL
                        </h3>
                        <p className="text-xs text-slate-400 mt-1 text-left">
                          Licenciamento de consultórios, controle absoluto de mentores cadastrados e métricas do ecossistema esportivo.
                        </p>
                      </div>
                      <div>
                        <button
                          onClick={() => {
                            setEditingMentorId(null);
                            setNewMentorForm({ nome: '', email: '', especialidade: '', telefone: '', regiao: '', atletasMaximos: 10 });
                            setShowMentorModal(true);
                          }}
                          className="bg-blue-600 hover:bg-blue-500 font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-2 transition cursor-pointer text-white"
                        >
                          <Plus className="w-4 h-4" />
                          <span>Cadastrar Novo Mentor</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
                      {[
                        { title: 'Mentores Clínicos', count: mentorsList.length.toString(), sub: 'Profissionais Ativos', color: 'text-indigo-400' },
                        { title: 'Atletas no Sistema', count: athletesList.length.toString(), sub: 'Prontidão tática neural', color: 'text-cyan-400' },
                        { title: 'Módulos Métricos', count: '10 Dimensões', sub: 'Vetores de Calibração', color: 'text-teal-400' },
                        { title: 'Fases Licenciadas', count: 'CT & Park', sub: 'Modalidades Habilitadas', color: 'text-amber-400' }
                      ].map((item, i) => (
                        <div key={i} className="bg-[#090f1d] p-5 rounded-2xl border border-white/5 text-left">
                          <span className="text-[10px] text-slate-500 font-mono tracking-widest block uppercase">{item.title}</span>
                          <div className={`text-2xl font-bold font-mono mt-2 ${item.color}`}>{item.count}</div>
                          <span className="text-xs text-slate-400 mt-1 block">{item.sub}</span>
                        </div>
                      ))}
                    </div>

                    {/* Supabase Diagnostic */}
                    <div className="bg-[#090f1d] p-6 rounded-2xl border border-white/5 space-y-4 text-left">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-sm font-bold text-slate-200">DIAGNÓSTICO DE CONEXÃO SUPABASE</h3>
                          <p className="text-xs text-slate-400 mt-1">Verifique se o banco de dados V2.0 está online e respondendo a consultas.</p>
                        </div>
                        <button
                          onClick={runDiagnostic}
                          disabled={diagnosticLoading}
                          className="bg-slate-800 hover:bg-slate-700 font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-2 transition cursor-pointer text-white disabled:opacity-50"
                        >
                          <Activity className={`w-4 h-4 ${diagnosticLoading ? 'animate-spin' : ''}`} />
                          <span>{diagnosticLoading ? 'Testando...' : 'Testar Conexão'}</span>
                        </button>
                      </div>
                      
                      {diagnosticResult && (
                        <div className={`mt-4 p-4 rounded-xl border text-xs font-mono ${diagnosticResult.status === 'success' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-red-500/10 border-red-500/20 text-red-400'}`}>
                          <div className="font-bold mb-2 flex items-center gap-2">
                            <span className={`w-2 h-2 rounded-full ${diagnosticResult.status === 'success' ? 'bg-emerald-400 animate-pulse' : 'bg-red-400'}`}></span>
                            {diagnosticResult.status.toUpperCase()} - {diagnosticResult.message}
                          </div>
                          {diagnosticResult.data && (
                            <pre className="mt-2 text-[10px] bg-black/30 p-2 rounded overflow-auto text-slate-300">
                              {JSON.stringify(diagnosticResult.data, null, 2)}
                            </pre>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Mentors Catalog management */}
                    <div className="bg-[#090f1d] p-6 rounded-2xl border border-white/5 space-y-4">
                      <h3 className="text-sm font-bold text-slate-200 text-left">CADASTRO DE LICENÇAS E MENTORES DA CLÍNICA</h3>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead>
                            <tr className="border-b border-white/5 text-slate-500 font-mono">
                              <th className="pb-3 pt-2 font-semibold">Nome / E-mail</th>
                              <th className="pb-3 pt-2 font-semibold">Especialidade / Foco</th>
                              <th className="pb-3 pt-2 font-semibold">Região / Contato</th>
                              <th className="pb-3 pt-2 font-semibold text-center">Atletas Máx.</th>
                              <th className="pb-3 pt-2 font-semibold text-right">Ações</th>
                            </tr>
                          </thead>
                          <tbody>
                            {mentorsList.length === 0 ? (
                              <tr>
                                <td colSpan={5} className="py-6 text-center text-slate-500">
                                  Nenhum mentor registrado no banco de dados SaaS.
                                </td>
                              </tr>
                            ) : (
                              mentorsList.map((m) => (
                                <tr key={m.id} className="border-b border-white/5 hover:bg-slate-950/40 text-left">
                                  <td className="py-3">
                                    <div className="font-bold text-white">{m.nome}</div>
                                    <div className="text-[11px] text-slate-500 font-mono">{m.email}</div>
                                  </td>
                                  <td className="py-3 text-slate-300 font-mono text-[11px]">{m.especialidade}</td>
                                  <td className="py-3">
                                    <div className="text-slate-300">{m.regiao || 'N/A'}</div>
                                    <div className="text-[11px] text-slate-500 font-mono">{m.telefone || 'S/T'}</div>
                                  </td>
                                  <td className="py-3 text-center text-indigo-400 font-bold font-mono">{m.atletasMaximos}</td>
                                  <td className="py-3 text-right space-x-1.5 whitespace-nowrap">
                                    <button
                                      onClick={() => {
                                        setEditingMentorId(m.id);
                                        setNewMentorForm({
                                          nome: m.nome,
                                          email: m.email,
                                          especialidade: m.especialidade,
                                          telefone: m.telefone,
                                          regiao: m.regiao,
                                          atletasMaximos: m.atletasMaximos
                                        });
                                        setShowMentorModal(true);
                                      }}
                                      className="p-1.5 bg-blue-950/20 hover:bg-blue-950/60 border border-blue-500/10 text-blue-400 hover:text-blue-300 rounded inline-block cursor-pointer transition"
                                      title="Editar Mentor"
                                    >
                                      <Edit className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      onClick={() => handleDeleteMentor(m.id)}
                                      className="p-1.5 bg-red-950/20 hover:bg-red-950/60 border border-red-500/10 text-red-400 hover:text-red-300 rounded inline-block cursor-pointer transition"
                                      title="Deletar Mentor"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* VISÃO GLOBAL DE MENTORES E SEUS ATLETAS ORIENTADOS */}
                    <div className="bg-[#090f1d] p-6 rounded-2xl border border-white/5 space-y-6 text-left">
                      <div>
                        <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2 font-sans">
                          <Users className="w-4 h-4 text-cyan-400" /> ECOSSISTEMA COMPLETO: RENDIMENTO & ATLETAS POR MENTOR ATIVO
                        </h3>
                        <p className="text-xs text-slate-400 mt-1">
                          Visão geral unificada para o Administrador Master acompanhar o status de prontidão neurocognitiva de cada surfista ou atleta de elite dividido por seu respectivo mentor.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                        {mentorsList.length === 0 ? (
                          <div className="col-span-2 p-8 text-center bg-slate-950/40 rounded-xl border border-dashed border-white/5 text-slate-500 text-xs">
                            Nenhum mentor registrado no ecossistema de dados. Cadastre um mentor para visualizar suas tutorias de atletas.
                          </div>
                        ) : (
                          mentorsList.map((m) => {
                            const mentorAthletes = athletesList.filter(a => a.mentorId === m.id);
                            return (
                              <div key={m.id} className="p-5 bg-slate-950/75 rounded-xl border border-white/5 space-y-4">
                                <div className="flex justify-between items-start border-b border-white/5 pb-3">
                                  <div>
                                    <h4 className="text-sm font-bold text-indigo-300 font-sans">{m.nome}</h4>
                                    <span className="text-[10px] text-slate-400 font-mono tracking-wide">{m.especialidade}</span>
                                  </div>
                                  <span className="text-[10px] bg-indigo-500/10 text-indigo-400 border border-indigo-500/15 px-2 py-1 rounded font-mono font-bold">
                                    Carteira: {mentorAthletes.length} de {m.atletasMaximos} máx
                                  </span>
                                </div>

                                <div className="space-y-2">
                                  {mentorAthletes.length === 0 ? (
                                    <div className="py-4 text-center text-slate-600 text-[11px] bg-slate-950 rounded border border-dashed border-white/5">
                                      Nenhum participante sob os cuidados clínicos deste mentor.
                                    </div>
                                  ) : (
                                    mentorAthletes.map((a) => {
                                      const isMonitored = selectedAthleteId === a.id;
                                      return (
                                        <div key={a.id} className="p-3 bg-[#090f1d] rounded-lg border border-white/5 flex items-center justify-between gap-3 hover:border-indigo-500/20 transition-all">
                                          <div className="flex items-center gap-3 min-w-0">
                                            <img src={a.fotoUrl} className="w-9 h-9 rounded object-cover flex-shrink-0" alt="" />
                                            <div className="min-w-0 text-left">
                                              <div className="flex items-center gap-1.5 flex-wrap">
                                                <h5 className="text-xs font-bold text-white truncate">{a.nome}</h5>
                                                <span className="text-[9px] bg-slate-800 text-slate-300 px-1 py-0.2 rounded font-mono">
                                                  {a.rankingAtual || 'WCL'}
                                                </span>
                                              </div>
                                              <p className="text-[10px] text-lime-400 font-mono truncate">{a.modalidade}</p>
                                            </div>
                                          </div>
                                          <div className="flex items-center gap-2">
                                            <button
                                              onClick={() => {
                                                selectAthleteContext(a.id);
                                                setActiveTab('dashboard');
                                                alert(`[AUDITORIA ADMIN] Workspace centralizado para analisar o prontuário de ${a.nome}`);
                                              }}
                                              className={`px-2 py-1 rounded text-[10px] font-mono transition font-bold ${
                                                isMonitored 
                                                  ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20' 
                                                  : 'bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer'
                                              }`}
                                            >
                                              {isMonitored ? 'Painel Ativo' : 'Ver Prontuário'}
                                            </button>
                                          </div>
                                        </div>
                                      );
                                    })
                                  )}
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>

                      {/* Atletas Sem Mentor Vinculado */}
                      {(() => {
                        const unassigned = athletesList.filter(a => !a.mentorId || !mentorsList.some(m => m.id === a.mentorId));
                        if (unassigned.length > 0) {
                          return (
                            <div className="p-4 bg-amber-950/15 border border-amber-500/20 rounded-xl space-y-3">
                              <h4 className="text-xs font-bold text-amber-400 font-mono uppercase tracking-wider">
                                Atletas de Elite Pendentes de Vinculação Clínica ({unassigned.length})
                              </h4>
                              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                                {unassigned.map((a) => (
                                  <div key={a.id} className="p-2.5 bg-slate-950 rounded-lg border border-white/5 flex items-center justify-between gap-3">
                                    <div className="flex items-center gap-2">
                                      <img src={a.fotoUrl} className="w-8 h-8 rounded object-cover" alt="" />
                                      <div>
                                        <h5 className="text-xs font-bold text-white leading-tight">{a.nome}</h5>
                                        <p className="text-[9px] text-amber-300 font-mono">{a.modalidade}</p>
                                      </div>
                                    </div>
                                    <button
                                      onClick={() => {
                                        selectAthleteContext(a.id);
                                        setActiveTab('dashboard');
                                        alert(`Carregando cockpit do atleta órfão: ${a.nome}`);
                                      }}
                                      className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-[9px] rounded font-mono transition inline-block cursor-pointer"
                                    >
                                      Analisar
                                    </button>
                                  </div>
                                ))}
                              </div>
                            </div>
                          );
                        }
                        return null;
                      })()}
                    </div>

                    <div className="bg-[#090f1d] p-6 rounded-2xl border border-white/5 space-y-4 font-sans text-left">
                      <h3 className="text-sm font-bold text-slate-200">GERENCIAMENTO METODOLÓGICO CLÍNICO</h3>
                      <div className="p-4 bg-slate-950 rounded-xl border border-white/5 text-xs text-slate-400 space-y-2 leading-relaxed">
                        <p>O Administrador Master tem controle absoluto sobre as fórmulas e equações do Mapa Neuroemocional de todos os usuários.</p>
                        <ul className="list-disc pl-5 space-y-1 font-mono text-[11px]">
                          <li>Fórmula Ativa: <code className="bg-slate-900 px-1 py-0.5 rounded font-mono text-cyan-300">OverallPerformance = Sum(All 10 Dimensions) / 10</code></li>
                        </ul>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'blueprint' && (
                  <div className="space-y-8 animate-fadeIn" id="blueprint-container">
                    
                    <div className="bg-gradient-to-r from-blue-950/50 via-[#071329] to-slate-900 border border-blue-500/20 p-6 rounded-2xl shadow-xl">
                      <div className="flex items-center gap-2 text-cyan-400 text-xs font-mono font-bold tracking-widest uppercase mb-2">
                        <Award className="w-5 h-5 animate-pulse text-cyan-400" /> SISTEMA OPERACIONAL O.N.D.A. | ARQUITETURA & DIAGNÓSTICO ELITE
                      </div>
                      <h2 className="text-xl font-bold text-white font-sans leading-tight">ESPECIFICAÇÕES DE PRODUTO, UX E PSICOLOGIA DO ESPORTE</h2>
                      <p className="text-xs text-slate-300 max-w-4xl mt-2 leading-relaxed">
                        Este documento consolida as especificações táticas sob a perspectiva de performance humana e engenharia de sistemas necessárias para conduzir o surfista profissional <strong className="text-cyan-300">Wiggolly Dantas (Guigui)</strong> de volta ao Championship Tour da WSL em 2026.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                      {/* Arquitetura */}
                      <div className="bg-[#090f1d] p-6 rounded-2xl border border-white/5 space-y-4 shadow-lg">
                        <h3 className="text-sm font-bold text-cyan-400 font-mono tracking-wider flex items-center gap-2 border-b border-white/5 pb-2">
                          <Layers className="w-4 h-4 text-cyan-400" /> 1. ARQUITETURA DO SISTEMA OPERACIONAL (O.N.D.A. OS)
                        </h3>
                        <p className="text-xs text-slate-300 leading-relaxed">
                          O <strong>O.N.D.A. OS</strong> foi projetado como um sistema fechado de microsserviços e persistência robusta, eliminando elementos de SaaS públicos ou complexidade corporativa:
                        </p>
                        <ul className="text-xs text-slate-400 space-y-2 list-disc list-inside">
                          <li><strong>Frontend:</strong> Single Page Application (SPA) em React 18, Vite e Tailwind CSS, otimizado para renderização e interações de 60 FPS (responsividade Whoop/Apple).</li>
                          <li><strong>Backend Core:</strong> Express local seguro com criptografia JWT de sessão e proxy reverso para os servidores de IA e Supabase.</li>
                          <li><strong>Durable Storage (Cloud + Off-grid):</strong> Sincronização offline-first com PostgreSQL no Supabase, permitindo que o Guigui carregue logins e logs em praias remotas sem perda de integridade dos dados de campo.</li>
                        </ul>
                      </div>

                      {/* Fluxo de Navegação */}
                      <div className="bg-[#090f1d] p-6 rounded-2xl border border-white/5 space-y-4 shadow-lg">
                        <h3 className="text-sm font-bold text-cyan-400 font-mono tracking-wider flex items-center gap-2 border-b border-white/5 pb-2">
                          <Compass className="w-4 h-4 text-cyan-400" /> 2. FLUXO DE NAVEGAÇÃO DE POUCO ATRITO (2 MIN MAX)
                        </h3>
                        <p className="text-xs text-slate-300 leading-relaxed">
                          O fluxo de UX foi lapidado para que o atleta complete todas as rotinas em menos de 120 segundos diários:
                        </p>
                        <div className="p-3 bg-slate-950 rounded-xl space-y-2 font-mono text-[10px] text-slate-400">
                          <div className="flex items-center gap-2 text-cyan-300">
                            <span className="font-bold">A. Entrada:</span> Biometria / Reconhecimento Facial (ou ID seguro)
                          </div>
                          <div className="flex items-center gap-2">
                            🔻 <span className="text-white">B. Dashboard:</span> Visão rápida do Score atualizado
                          </div>
                          <div className="flex items-center gap-2">
                            🔻 <span className="text-white">C. Check-In:</span> Sliders rápidos de 0 a 10 (energia, foco) + Gravação de áudio/vídeo
                          </div>
                          <div className="flex items-center gap-2">
                            🔻 <span className="text-white">D. Ativação:</span> Execução de áudios de 12Hz do Protocolo Flow / Presença / Reset
                          </div>
                          <div className="flex items-center gap-2 text-cyan-300">
                            <span className="font-bold">E. Fechamento:</span> ONDA AI formula recomendações e recalcula o Score da bateria
                          </div>
                        </div>
                      </div>

                      {/* Estrutura do O.N.D.A. Score */}
                      <div className="bg-[#090f1d] p-6 rounded-2xl border border-white/5 space-y-4 shadow-lg">
                        <h3 className="text-sm font-bold text-cyan-400 font-mono tracking-wider flex items-center gap-2 border-b border-white/5 pb-2">
                          <Sliders className="w-4 h-4 text-cyan-400" /> 3. ESTRUTURA DO O.N.D.A. SCORE DO ATLETA
                        </h3>
                        <p className="text-xs text-slate-300 leading-relaxed">
                          O índice proprietário (de 0 a 100) reflete as <strong>6 dimensões determinantes</strong> do atleta:
                        </p>
                        <div className="grid grid-cols-2 gap-3 text-[11px]">
                          <div className="bg-slate-950 p-2.5 rounded-xl border border-white/5">
                            <span className="text-cyan-400 font-bold block font-mono">1. FLOW (20%)</span>
                            <span className="text-slate-400">Estado de imersão somatossensorial sem estresse.</span>
                          </div>
                          <div className="bg-slate-950 p-2.5 rounded-xl border border-white/5">
                            <span className="text-teal-400 font-bold block font-mono">2. PRESENÇA (20%)</span>
                            <span className="text-slate-400">Foco estrito no momento atual.</span>
                          </div>
                          <div className="bg-slate-950 p-2.5 rounded-xl border border-white/5">
                            <span className="text-emerald-400 font-bold block font-mono">3. RECUPERAÇÃO (15%)</span>
                            <span className="text-slate-400">Padrão de sono, HRV e repouso muscular.</span>
                          </div>
                          <div className="bg-slate-950 p-2.5 rounded-xl border border-white/5">
                            <span className="text-amber-400 font-bold block font-mono">4. CONFIANÇA (15%)</span>
                            <span className="text-slate-400">Firmeza psicológica na tomada de decisões.</span>
                          </div>
                          <div className="bg-slate-950 p-2.5 rounded-xl border border-white/5">
                            <span className="text-purple-400 font-bold block font-mono">5. PRESSÃO (15%)</span>
                            <span className="text-slate-400">Resposta à adversidade e prioridade.</span>
                          </div>
                          <div className="bg-slate-950 p-2.5 rounded-xl border border-white/5">
                            <span className="text-rose-400 font-bold block font-mono">6. CONSISTÊNCIA (15%)</span>
                            <span className="text-slate-400">Persistência nas rotinas sob cansaço.</span>
                          </div>
                        </div>
                      </div>

                      {/* Algoritmo de Cálculo */}
                      <div className="bg-[#090f1d] p-6 rounded-2xl border border-white/5 space-y-4 shadow-lg">
                        <h3 className="text-sm font-bold text-cyan-400 font-mono tracking-wider flex items-center gap-2 border-b border-white/5 pb-2">
                          <Activity className="w-4 h-4 text-cyan-400" /> 4. ALGORITMO INICIAL DE CÁLCULO DO SCORE
                        </h3>
                        <p className="text-xs text-slate-300 leading-relaxed">
                          O score é computado no backend ponderando os inputs do check-in com as notas históricas de treino e campeonato.
                        </p>
                        <div className="p-4 bg-slate-950 rounded-xl space-y-2 border border-white/5">
                          <div className="text-xs font-mono text-cyan-300">
                            Fórmula: S = [ (F * 0.2) + (P * 0.2) + (R * 0.15) + (C * 0.15) + (Pr * 0.15) + (Co * 0.15) ] * 10
                          </div>
                          <p className="text-[11px] text-slate-400 leading-relaxed">
                            <strong>Zonas de Prontidão:</strong>
                          </p>
                          <ul className="text-[11px] text-slate-400 space-y-1">
                            <li>🟢 <strong className="text-emerald-400 font-mono font-bold">85 - 100: Zona Dourada</strong> - Estado ideal. Pronto para dominar baterias táticas em ondas pesadas.</li>
                            <li>🟡 <strong className="text-amber-400 font-mono font-bold">60 - 84: Zona de Vigilância</strong> - Atenção a oscilações. Aplicar protocolo de FLOW imediato antes de entrar no mar.</li>
                            <li>🔴 <strong className="text-rose-450 font-mono font-bold">0 - 59: Zona de Esgotamento</strong> - Cortisol alto. Entrar em ciclo de suspensão e aplicar o Protocolo RESET imediato de 15 minutos.</li>
                          </ul>
                        </div>
                      </div>

                      {/* Design System */}
                      <div className="bg-[#090f1d] p-6 rounded-2xl border border-white/5 space-y-4 shadow-lg">
                        <h3 className="text-sm font-bold text-cyan-400 font-mono tracking-wider flex items-center gap-2 border-b border-white/5 pb-2">
                          <User className="w-4 h-4 text-cyan-400" /> 5. DESIGN SYSTEM PREMIUM E WIREFRAMES
                        </h3>
                        <p className="text-xs text-slate-300 leading-relaxed">
                          Uma estética sóbria e focada baseada em referências como Apple Health e Whoop:
                        </p>
                        <ul className="text-xs text-slate-400 space-y-2">
                          <li>🎨 <strong>Paleta de Cores:</strong> Deep Blue (#030712) para a imersão oceânica, Preto Absoluto (#020617) para foco lateral, Branco Puro (#ffffff) para clareza tipográfica, e Cinza Grafite premium.</li>
                          <li>✍️ <strong>Tipografia Tática:</strong> Letras serifadas elegantes e Space Grotesk para contrastar dados do JetBrains Mono.</li>
                          <li>📺 <strong>Layout / Wireframes:</strong> Sem molduras, com botões amplos para uso com dedos molhados na praia de forma instantânea.</li>
                        </ul>
                      </div>

                      {/* Banco do Dados Relacional */}
                      <div className="bg-[#090f1d] p-6 rounded-2xl border border-white/5 space-y-4 shadow-lg">
                        <h3 className="text-sm font-bold text-cyan-400 font-mono tracking-wider flex items-center gap-2 border-b border-white/5 pb-2">
                          <Database className="w-4 h-4" /> 6. ESQUEMA DO BANCO DE DADOS RELACIONAL
                        </h3>
                        <pre className="text-cyan-300 bg-slate-950 p-3.5 rounded-xl text-[10px] overflow-x-auto font-mono scrollbar-thin">
{`CREATE TABLE atletas_onda (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome VARCHAR(100) NOT NULL,
  ranking VARCHAR(50),
  lesoes TEXT[],
  patrocinadores TEXT[]
);

CREATE TABLE diario_checkin (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  atleta_id UUID REFERENCES atletas_onda(id),
  energia INT, confianca INT,
  clareza INT, presenca INT,
  ansiedade INT, motivacao INT,
  como_estou_hoje TEXT,
  data_checkin DATE DEFAULT CURRENT_DATE
);`}
                        </pre>
                      </div>

                      {/* MVP & Validação */}
                      <div className="bg-[#090f1d] p-6 rounded-2xl border border-white/5 space-y-4 shadow-lg">
                        <h3 className="text-sm font-bold text-cyan-400 font-mono tracking-wider flex items-center gap-2 border-b border-white/5 pb-2">
                          <CheckCircle className="w-4 h-4 text-cyan-400" /> 7. MVP PILOTO DO ATLETA (VALOR REAL IMEDIATO)
                        </h3>
                        <p className="text-xs text-slate-300 leading-relaxed">
                          O MVP atual entrega as metas de campo sem infraestrutura inflada:
                        </p>
                        <ul className="text-xs text-slate-400 space-y-1.5 list-disc list-inside">
                          <li>Monitoramento contínuo das 6 flutuações cognitivas chave.</li>
                          <li>Cronômetro nativo de bio-estimulação com ciclo guiado de respiração de 12Hz.</li>
                          <li>Histórico documental e fita analítica do Challenger Series.</li>
                          <li>Geração instantânea e blindagem de dados utilizando o Coach O.N.D.A..</li>
                        </ul>
                      </div>

                      {/* Escala e Transição SaaS */}
                      <div className="bg-[#090f1d] p-6 rounded-2xl border border-white/5 space-y-4 shadow-lg">
                        <h3 className="text-sm font-bold text-cyan-400 font-mono tracking-wider flex items-center gap-2 border-b border-white/5 pb-2">
                          <Zap className="w-4 h-4 text-cyan-400" /> 8. ESTRATÉGIA DE CONQUISTA E ESCALA SAAS FUTURA
                        </h3>
                        <p className="text-xs text-slate-300 leading-relaxed">
                          Após sedimentar o retorno do Guigui ao CT com o método, a arquitetura O.N.D.A OS pode ser tracionada comercialmente em escala global:
                        </p>
                        <ul className="text-xs text-slate-400 space-y-1.5 list-disc list-inside">
                          <li><strong>Fase 1 (Validação de Elite):</strong> Case do Wiggolly Dantas na WSL 2026.</li>
                          <li><strong>Fase 2 (SaaS Multitenant):</strong> Segregação de esquemas no Postgres para isolar dados de atletas (esquemas individuais por cliente, ex: confederações nacionais de surf e tênis).</li>
                          <li><strong>Fase 3 (Licenciamento B2B2C):</strong> Modelos de assinatura por clube ou mensalidade para psicólogos credenciados.</li>
                        </ul>
                      </div>

                    </div>
                  </div>
                )}

                  </>
                )}
              </>
            )}

          </div>

        </main>

        {/* ========================================================
            MODAL OVERLAY: CADASTRAR OU EDITAR MENTOR (ADMIN ONLY)
            ======================================================== */}
        {showMentorModal && (
          <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-[#090f1d] border border-white/10 w-full max-w-lg rounded-2xl shadow-2xl p-6 relative font-sans text-left space-y-4 my-8">
              <div className="flex justify-between items-center border-b border-white/5 pb-3">
                <h3 className="text-md font-bold text-white flex items-center gap-2">
                  <Database className="w-5 h-5 text-blue-400" />
                  <span>{editingMentorId ? 'Editar Mentor Licenciado' : 'Cadastrar Novo Mentor O.N.D.A.'}</span>
                </h3>
                <button
                  onClick={() => { setShowMentorModal(false); setEditingMentorId(null); }}
                  className="text-slate-400 hover:text-white transition cursor-pointer text-sm"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleSaveMentor} className="space-y-4 text-xs">
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 uppercase font-mono block">Nome Completo</label>
                  <input
                    type="text"
                    required
                    value={newMentorForm.nome}
                    onChange={(e) => setNewMentorForm({ ...newMentorForm, nome: e.target.value })}
                    className="w-full bg-slate-950 border border-white/5 rounded-xl p-3 text-white focus:outline-none focus:ring-1 focus:ring-blue-500 placeholder-slate-600"
                    placeholder="Ex: Dr. Roberto Marques"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-400 uppercase font-mono block">E-mail Corporativo</label>
                    <input
                      type="email"
                      required
                      value={newMentorForm.email}
                      onChange={(e) => setNewMentorForm({ ...newMentorForm, email: e.target.value })}
                      className="w-full bg-slate-950 border border-white/5 rounded-xl p-3 text-white focus:outline-none focus:ring-1 focus:ring-blue-500 placeholder-slate-600"
                      placeholder="Ex: roberto.marques@onda.com"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-400 uppercase font-mono block">Senha de Acesso</label>
                    <input
                      type="text"
                      required
                      value={newMentorForm.senha}
                      onChange={(e) => setNewMentorForm({ ...newMentorForm, senha: e.target.value })}
                      className="w-full bg-slate-950 border border-white/5 rounded-xl p-3 text-white focus:outline-none focus:ring-1 focus:ring-blue-500 placeholder-slate-600 font-mono"
                      placeholder="Ex: 123"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-400 uppercase font-mono block">Especialidade / Foco Médico</label>
                    <input
                      type="text"
                      value={newMentorForm.especialidade}
                      onChange={(e) => setNewMentorForm({ ...newMentorForm, especialidade: e.target.value })}
                      className="w-full bg-slate-950 border border-white/5 rounded-xl p-3 text-white focus:outline-none focus:ring-1 focus:ring-blue-500 placeholder-slate-600"
                      placeholder="Ex: Neuropsicologia de Elite"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-400 uppercase font-mono block">Região / Local de Atendimento</label>
                    <input
                      type="text"
                      value={newMentorForm.regiao}
                      onChange={(e) => setNewMentorForm({ ...newMentorForm, regiao: e.target.value })}
                      className="w-full bg-slate-950 border border-white/5 rounded-xl p-3 text-white focus:outline-none focus:ring-1 focus:ring-blue-500 placeholder-slate-600"
                      placeholder="Ex: São Paulo, SP"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-400 uppercase font-mono block">Telefone de Contato</label>
                    <input
                      type="text"
                      value={newMentorForm.telefone}
                      onChange={(e) => setNewMentorForm({ ...newMentorForm, telefone: e.target.value })}
                      className="w-full bg-slate-950 border border-white/5 rounded-xl p-3 text-white focus:outline-none focus:ring-1 focus:ring-blue-500 placeholder-slate-600"
                      placeholder="Ex: (11) 98765-4321"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-400 uppercase font-mono block">Capacidade Máxima de Atletas</label>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      required
                      value={newMentorForm.atletasMaximos}
                      onChange={(e) => setNewMentorForm({ ...newMentorForm, atletasMaximos: Number(e.target.value) || 10 })}
                      className="w-full bg-slate-950 border border-white/5 rounded-xl p-3 text-white focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-3 border-t border-white/5">
                  <button
                    type="button"
                    onClick={() => { setShowMentorModal(false); setEditingMentorId(null); }}
                    className="px-4 py-2 bg-slate-950 hover:bg-slate-900 border border-white/5 rounded-xl transition font-bold cursor-pointer text-slate-300"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold transition cursor-pointer"
                  >
                    {editingMentorId ? 'Salvar Alterações' : 'Conceder Licença'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ========================================================
            MODAL OVERLAY: CADASTRAR NOVO ATLETA DENTRO DO SAAS
            ======================================================== */}
        {showAthleteModal && (
          <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-[#090f1d] border border-white/10 w-full max-w-2xl rounded-2xl shadow-2xl p-6 relative font-sans text-left space-y-4 my-8">
              <div className="flex justify-between items-center border-b border-white/5 pb-3">
                <h3 className="text-md font-bold text-white flex items-center gap-2">
                  <Users className="w-5 h-5 text-indigo-400" />
                  <span>Cadastrar Atleta de Alto Rendimento</span>
                </h3>
                <button
                  onClick={() => setShowAthleteModal(false)}
                  className="text-slate-400 hover:text-white transition cursor-pointer text-sm"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleRegisterAthlete} className="space-y-4 text-xs">
                
                {/* 1. MENTOR ASSIGNMENT SELECT DROPDOWN */}
                <div className="p-3.5 bg-indigo-950/20 border border-indigo-500/15 rounded-xl space-y-1">
                  <label className="text-[10px] text-indigo-300 uppercase font-mono font-bold block">Vincular a este Mentor Autorizado</label>
                  <select
                    value={newAthleteForm.mentorId}
                    onChange={(e) => setNewAthleteForm({ ...newAthleteForm, mentorId: e.target.value })}
                    className="w-full bg-slate-950 border border-white/5 rounded-xl p-3 text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer text-xs font-semibold"
                  >
                    {mentorsList.length === 0 ? (
                      <option value="mentor-1">Dr. Roberto Marques (Mentor Padrão)</option>
                    ) : (
                      mentorsList.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.nome} — {m.especialidade} ({m.regiao})
                        </option>
                      ))
                    )}
                  </select>
                  <p className="text-[9px] text-slate-400 leading-normal mt-1">
                    O atleta ficará associado diretamente à carteira e aos relatórios de evolução clínica deste profissional de rendimento mental.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-400 uppercase font-mono block">Nome do Atleta</label>
                    <input
                      type="text"
                      required
                      value={newAthleteForm.nome}
                      onChange={(e) => setNewAthleteForm({ ...newAthleteForm, nome: e.target.value })}
                      className="w-full bg-slate-950 border border-white/5 rounded-xl p-3 text-white focus:outline-none"
                      placeholder="Ex: Thiago Swell"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-400 uppercase font-mono block">E-mail de Login</label>
                    <input
                      type="email"
                      required
                      value={newAthleteForm.email}
                      onChange={(e) => setNewAthleteForm({ ...newAthleteForm, email: e.target.value })}
                      className="w-full bg-slate-950 border border-white/5 rounded-xl p-3 text-white focus:outline-none"
                      placeholder="Ex: thiago.swell@onda.com"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-400 uppercase font-mono block">Senha de Acesso</label>
                    <input
                      type="text"
                      required
                      value={newAthleteForm.senha}
                      onChange={(e) => setNewAthleteForm({ ...newAthleteForm, senha: e.target.value })}
                      className="w-full bg-slate-950 border border-white/5 rounded-xl p-3 text-white focus:outline-none font-mono"
                      placeholder="Ex: 123"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-400 uppercase font-mono block">Modalidade Esportiva</label>
                    <input
                      type="text"
                      value={newAthleteForm.modalidade}
                      onChange={(e) => setNewAthleteForm({ ...newAthleteForm, modalidade: e.target.value })}
                      className="w-full bg-slate-950 border border-white/5 rounded-xl p-3 text-white focus:outline-none"
                      placeholder="Ex: Surf CT / Skate Park Pro"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-400 uppercase font-mono block">Ranking Atual no Circuito</label>
                    <input
                      type="text"
                      value={newAthleteForm.rankingAtual}
                      onChange={(e) => setNewAthleteForm({ ...newAthleteForm, rankingAtual: e.target.value })}
                      className="w-full bg-slate-950 border border-white/5 rounded-xl p-3 text-white focus:outline-none"
                      placeholder="Ex: 5º lugar no Ranking do CT"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 uppercase font-mono block">Objetivo Principal de Temporada</label>
                  <input
                    type="text"
                    value={newAthleteForm.objetivoPrincipal}
                    onChange={(e) => setNewAthleteForm({ ...newAthleteForm, objetivoPrincipal: e.target.value })}
                    className="w-full bg-slate-950 border border-white/5 rounded-xl p-3 text-white focus:outline-none"
                    placeholder="Ex: Obter vaga nas Olimpíadas e restaurar o flow state sob pressão..."
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 uppercase font-mono block">Link da Foto de Perfil</label>
                  <input
                    type="text"
                    value={newAthleteForm.fotoUrl}
                    onChange={(e) => setNewAthleteForm({ ...newAthleteForm, fotoUrl: e.target.value })}
                    className="w-full bg-slate-950 border border-white/5 rounded-xl p-3 text-white focus:outline-none font-mono"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-400 uppercase font-mono block">Staff Técnico: Coach Mental</label>
                    <input
                      type="text"
                      value={newAthleteForm.coachMental}
                      onChange={(e) => setNewAthleteForm({ ...newAthleteForm, coachMental: e.target.value })}
                      className="w-full bg-slate-950 border border-white/5 rounded-xl p-3 text-white focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-400 uppercase font-mono block">Staff Técnico: Shaper / Fornecedor Técnico</label>
                    <input
                      type="text"
                      value={newAthleteForm.shaper}
                      onChange={(e) => setNewAthleteForm({ ...newAthleteForm, shaper: e.target.value })}
                      className="w-full bg-slate-950 border border-white/5 rounded-xl p-3 text-white focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-400 uppercase font-mono block">Sponsors / Patrocinadores (separados por vírgula)</label>
                    <input
                      type="text"
                      value={newAthleteForm.patrocinadoresText}
                      onChange={(e) => setNewAthleteForm({ ...newAthleteForm, patrocinadoresText: e.target.value })}
                      className="w-full bg-slate-950 border border-white/5 rounded-xl p-3 text-white focus:outline-none"
                      placeholder="Ex: Oi, Corona, Monster"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-400 uppercase font-mono block">Limitações / Histórico de Lesões Recentes</label>
                    <input
                      type="text"
                      value={newAthleteForm.historicoLesoesText}
                      onChange={(e) => setNewAthleteForm({ ...newAthleteForm, historicoLesoesText: e.target.value })}
                      className="w-full bg-slate-950 border border-white/5 rounded-xl p-3 text-white focus:outline-none"
                      placeholder="Ex: Entorse leve do joelho esquerdo"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-3 border-t border-white/5">
                  <button
                    type="button"
                    onClick={() => setShowAthleteModal(false)}
                    className="px-4 py-2 bg-slate-950 hover:bg-slate-900 border border-white/5 rounded-xl transition font-bold cursor-pointer text-slate-300"
                  >
                    Voltar
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold transition cursor-pointer"
                  >
                    Integrar Atleta à O.N.D.A.
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ========================================================
            MODAL OVERLAY: CONTROLE DE FLUXO & SINTONIA DO MENTOR
            ======================================================== */}
        {showCoachEntranceSelector && currentRole === 'coach' && (
          <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto animate-fade-in" id="mentor-entrance-overlay">
            <div className="bg-[#090f1d] border border-white/10 w-full max-w-2xl rounded-2xl shadow-2xl p-6 relative font-sans text-left space-y-5 my-8">
              
              <div className="flex justify-between items-center border-b border-white/5 pb-4">
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <Activity className="w-5 h-5 text-indigo-400" />
                    <span>Sintonizar Cockpit de Alto Rendimento</span>
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Como Mentor, selecione com qual atleta de elite irá trabalhar nesta sessão ou integre um novo perfil.
                  </p>
                </div>
                {/* Permite fechar se já houver um atleta sintonizado */}
                {selectedAthleteId && (
                  <button
                    onClick={() => setShowCoachEntranceSelector(false)}
                    className="text-slate-400 hover:text-white transition cursor-pointer text-sm"
                  >
                    ✕
                  </button>
                )}
              </div>

              {athletesList.length > 0 ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-2.5 max-h-[280px] overflow-y-auto pr-1">
                    {athletesList.map((a) => {
                      const isSelected = selectedAthleteId === a.id;
                      return (
                        <div
                          key={a.id}
                          onClick={() => {
                            selectAthleteContext(a.id);
                            setShowCoachEntranceSelector(false);
                          }}
                          className={`p-3.5 rounded-xl border transition-all flex items-center justify-between gap-4 cursor-pointer text-left ${
                            isSelected
                              ? 'bg-indigo-950/40 border-indigo-500/50 shadow-md shadow-indigo-500/5'
                              : 'bg-slate-950 hover:bg-slate-900 border-white/5'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <img src={a.fotoUrl} className="w-11 h-11 rounded-lg object-cover" alt="" />
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-slate-200 text-sm">{a.nome}</span>
                                <span className="text-[9px] bg-[#1e293b] text-indigo-300 px-1.5 py-0.5 rounded font-mono uppercase font-bold">
                                  {a.rankingAtual || 'Elite'}
                                </span>
                              </div>
                              <p className="text-[11px] text-cyan-400 font-mono mt-0.5">{a.modalidade}</p>
                              <p className="text-[10px] text-slate-500 mt-0.5 flex items-center gap-1">
                                <span className="font-bold text-slate-400">E-mail:</span> {a.email}
                              </p>
                            </div>
                          </div>
                          
                          <button
                            type="button"
                            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition font-sans ${
                              isSelected
                                ? 'bg-indigo-500/20 text-indigo-300 pointer-events-none'
                                : 'bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer'
                            }`}
                          >
                            {isSelected ? 'Sintonizado' : 'Sintonizar'}
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex justify-between items-center pt-3 border-t border-white/5 flex-wrap gap-2">
                    <p className="text-[10px] text-slate-400 max-w-xs leading-normal">
                      Pressione um atleta para carregar imediatamente todos os seus dados clínicos, diários mentais e logs de estresse cortical.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setShowCoachEntranceSelector(false);
                        setShowAthleteModal(true);
                      }}
                      className="bg-indigo-900/40 hover:bg-indigo-900/80 text-indigo-300 border border-indigo-500/20 font-bold px-4 py-2 rounded-xl text-[11px] flex items-center gap-1.5 transition cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Cadastrar Novo Atleta</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4 font-sans">
                  <div className="p-4 bg-amber-500/10 border border-amber-500/25 rounded-xl space-y-1.5 text-left text-xs text-amber-300">
                    <span className="font-bold uppercase tracking-wider text-[10px] block font-mono">⚠️ Nenhum Atleta sob Tutoria</span>
                    <p className="leading-relaxed">
                      Não há nenhum atleta cadastrado para a sua conta de mentor até o momento. Todos os dados das planilhas, notas cortical, diários mentais e históricos do atleta devem estar sintonizados a um perfil de atleta real de alto rendimento.
                    </p>
                  </div>

                  <div className="bg-slate-950 p-4 rounded-xl border border-white/5 space-y-3">
                    <span className="font-bold text-white text-xs block border-b border-white/5 pb-2 uppercase tracking-wide">Ficha de Cadastro do Atleta (Salvo no Banco de Dados)</span>
                    
                    <form onSubmit={async (e) => {
                      await handleRegisterAthlete(e);
                      setShowCoachEntranceSelector(false);
                    }} className="space-y-4 text-xs">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[10px] text-slate-400 uppercase font-mono block">Nome Completo do Atleta *</label>
                          <input
                            type="text"
                            required
                            value={newAthleteForm.nome}
                            onChange={(e) => setNewAthleteForm({ ...newAthleteForm, nome: e.target.value })}
                            className="w-full bg-[#090f1d] border border-white/5 rounded-lg p-2.5 text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                            placeholder="Ex: Wiggolly Dantas"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] text-slate-400 uppercase font-mono block">Endereço de E-mail *</label>
                          <input
                            type="email"
                            required
                            value={newAthleteForm.email}
                            onChange={(e) => setNewAthleteForm({ ...newAthleteForm, email: e.target.value })}
                            className="w-full bg-[#090f1d] border border-white/5 rounded-lg p-2.5 text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                            placeholder="Ex: viveravidasonhada@gmail.com"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[10px] text-slate-400 uppercase font-mono block">Senha de Acesso do Atleta</label>
                          <input
                            type="password"
                            value={newAthleteForm.senha}
                            onChange={(e) => setNewAthleteForm({ ...newAthleteForm, senha: e.target.value })}
                            className="w-full bg-[#090f1d] border border-white/5 rounded-lg p-2.5 text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                            placeholder="123"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] text-slate-400 uppercase font-mono block">Modalidade Esportiva</label>
                          <input
                            type="text"
                            value={newAthleteForm.modalidade}
                            onChange={(e) => setNewAthleteForm({ ...newAthleteForm, modalidade: e.target.value })}
                            className="w-full bg-[#090f1d] border border-white/5 rounded-lg p-2.5 text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                            placeholder="Surf de Alta Performance"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[10px] text-slate-400 uppercase font-mono block">Ranking Atual</label>
                          <input
                            type="text"
                            value={newAthleteForm.rankingAtual}
                            onChange={(e) => setNewAthleteForm({ ...newAthleteForm, rankingAtual: e.target.value })}
                            className="w-full bg-[#090f1d] border border-white/5 rounded-lg p-2.5 text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                            placeholder="Championship Tour Candidate"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] text-slate-400 uppercase font-mono block">Objetivo Principal de Rendimento</label>
                          <input
                            type="text"
                            value={newAthleteForm.objetivoPrincipal}
                            onChange={(e) => setNewAthleteForm({ ...newAthleteForm, objetivoPrincipal: e.target.value })}
                            className="w-full bg-[#090f1d] border border-white/5 rounded-lg p-2.5 text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                            placeholder="Equilíbrio mental e foco total"
                          />
                        </div>
                      </div>

                      <div className="flex justify-end gap-3 pt-3 border-t border-white/5">
                        <button
                          type="submit"
                          className="px-6 py-2.5 bg-indigo-650 hover:bg-indigo-600 text-white rounded-xl font-bold transition cursor-pointer text-xs flex items-center justify-center gap-2 w-full sm:w-auto mt-2"
                        >
                          <Check className="w-4 h-4" />
                          <span>Cadastrar & Sintonizar Cockpit</span>
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}

            </div>
          </div>
        )}

      </div>

      {/* SPRINT 1 MODALS */}
      {/* Checkin Modal */}
      {showCheckinModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#030712]/80 backdrop-blur-sm">
          <div className="bg-[#090f1d] border border-white/10 p-6 rounded-2xl w-full max-w-md shadow-2xl relative">
            <h3 className="text-xl font-bold text-white mb-2">Check-in O.N.D.A.</h3>
            <p className="text-xs text-slate-400 mb-6 leading-relaxed">Avalie sua condição agora. O Coach O.N.D.A. determinará qual ativação seu sistema nervoso precisa neste instante.</p>
            
            <div className="space-y-3 mb-6">
              {[
                { state: 'Hipervigilância', desc: 'Acelerado, ansioso, mente não para' },
                { state: 'Letargia', desc: 'Desmotivado, sem energia, pesado' },
                { state: 'Hipercontrole', desc: 'Tenso, rígido, tentando forçar resultados' },
                { state: 'Fadiga', desc: 'Exausto física ou mentalmente' },
                { state: 'Dispersão', desc: 'Desfocado, não consegue manter a atenção' }
              ].map((opt) => (
                <button
                  key={opt.state}
                  onClick={() => setCheckinStateSelection(opt.state)}
                  className={`w-full text-left p-3 rounded-xl border transition-all ${
                    checkinStateSelection === opt.state
                      ? 'bg-cyan-500/10 border-cyan-500/50 text-cyan-300 ring-1 ring-cyan-500/30'
                      : 'bg-slate-900 border-white/5 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <div className="font-bold text-sm">{opt.state}</div>
                  <div className="text-[11px] text-slate-500">{opt.desc}</div>
                </button>
              ))}
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setShowCheckinModal(false)}
                className="flex-1 bg-white/5 hover:bg-white/10 text-white font-bold py-3 rounded-xl text-xs transition cursor-pointer"
              >
                Cancelar
              </button>
              <button
                onClick={handleCheckinSubmit}
                className="flex-1 bg-cyan-600 hover:bg-cyan-500 text-white font-bold py-3 rounded-xl text-xs transition cursor-pointer"
              >
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SPRINT 3: Coach Recommendation Modal */}
      {showCoachRecommendationModal && currentCoachInsight && activeActivationConfig && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#030712]/90 backdrop-blur-md animate-in zoom-in-95 duration-200">
          <div className="bg-[#090f1d] border border-cyan-500/30 p-8 rounded-3xl w-full max-w-xl shadow-[0_0_50px_rgba(6,182,212,0.15)] relative">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-cyan-900 border border-cyan-500/50 text-cyan-300 font-mono text-[10px] px-3 py-1 rounded-full tracking-widest uppercase flex items-center gap-2">
              <Brain className="w-3 h-3" /> Coach O.N.D.A.
            </div>

            <div className="mt-4 mb-6">
              <p className="text-lg text-white leading-relaxed font-light italic text-center">
                "{currentCoachInsight.coachMessage}"
              </p>
            </div>

            <div className="bg-slate-900/50 border border-white/5 rounded-2xl p-5 mb-8">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-4">
                <div>
                  <div className="text-[10px] text-slate-500 font-mono mb-1 uppercase tracking-widest">Recomendação</div>
                  <h4 className="text-xl font-bold text-white">{activeActivationConfig.name}</h4>
                </div>
                <div className="bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs px-3 py-1.5 rounded-lg font-mono">
                  {currentCoachInsight.recommendedTransition}
                </div>
              </div>
              <p className="text-xs text-slate-400 mb-4">{currentCoachInsight.methodologicalJustification}</p>
              
              <div className="flex items-center gap-4 text-xs font-mono text-slate-500 border-t border-white/5 pt-4">
                <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {activeActivationConfig.estimatedTimeMin} MIN</span>
                <span className="flex items-center gap-1"><Layers className="w-3.5 h-3.5" /> {activeActivationConfig.category}</span>
              </div>
            </div>

            <div className="flex gap-4">
              <button
                onClick={() => setShowCoachRecommendationModal(false)}
                className="flex-1 bg-white/5 hover:bg-white/10 text-white font-bold py-3.5 rounded-xl text-sm transition cursor-pointer"
              >
                Dispensar
              </button>
              <button
                onClick={handleStartRecommendedSession}
                className="flex-[2] bg-cyan-600 hover:bg-cyan-500 text-white font-bold py-3.5 rounded-xl text-sm transition cursor-pointer shadow-lg shadow-cyan-500/20"
              >
                Iniciar Ativação
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Session Modal */}
      {showSessionModal && currentSession && activeActivationConfig && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center p-4 bg-[#030712] animate-in fade-in duration-300">
          <div className="absolute top-8 left-8 text-cyan-500 font-mono text-xs flex items-center gap-2">
            <Activity className="w-4 h-4 animate-pulse" /> SESSÃO DE ATIVAÇÃO O.N.D.A.
          </div>
          
          <div className="max-w-3xl w-full text-center space-y-8 mt-12">
            <div>
              <div className="text-slate-400 text-sm font-mono mb-2 uppercase tracking-widest">{activeActivationConfig.code}</div>
              <h2 className="text-4xl md:text-5xl font-bold text-white tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-cyan-300">
                {activeActivationConfig.name}
              </h2>
              <p className="text-slate-400 max-w-lg mx-auto mt-4 text-sm leading-relaxed">{activeActivationConfig.objective}</p>
            </div>

            <div className="flex items-center justify-center gap-2 mt-8">
              {activeActivationConfig.steps.map((step, idx) => (
                <div key={idx} className={`h-1.5 rounded-full transition-all duration-500 ${idx === activationStepIndex ? 'w-12 bg-cyan-400' : idx < activationStepIndex ? 'w-6 bg-cyan-800' : 'w-6 bg-slate-800'}`} />
              ))}
            </div>

            <div className="bg-slate-900/50 border border-white/5 rounded-3xl p-8 max-w-xl mx-auto relative overflow-hidden min-h-[300px] flex flex-col justify-center">
              {activeActivationConfig.steps[activationStepIndex]?.animation === 'breathe' && (
                <div className="absolute inset-0 bg-cyan-500/5 animate-pulse duration-[4000ms]" />
              )}
              {activeActivationConfig.steps[activationStepIndex]?.animation === 'pulse' && (
                <div className="absolute inset-0 bg-orange-500/5 animate-ping duration-[1000ms]" />
              )}
              {activeActivationConfig.steps[activationStepIndex]?.animation === 'focus' && (
                <div className="absolute inset-0 flex items-center justify-center">
                   <div className="w-full h-[2px] bg-cyan-500/20 shadow-[0_0_15px_rgba(6,182,212,0.5)]" />
                </div>
              )}
              
              <div className="relative z-10">
                <div className="text-cyan-500 font-mono text-sm mb-4 uppercase tracking-wider font-bold">
                  Etapa {activationStepIndex + 1}: {activeActivationConfig.steps[activationStepIndex]?.name}
                </div>
                <h3 className="text-3xl font-bold text-white mb-4">
                  {activeActivationConfig.steps[activationStepIndex]?.instruction}
                </h3>
                <p className="text-slate-400 text-lg">
                  {activeActivationConfig.steps[activationStepIndex]?.subInstruction}
                </p>
              </div>
            </div>

            <div className="relative w-48 h-48 mx-auto flex items-center justify-center my-8">
              <div className="absolute inset-0 rounded-full bg-cyan-500/10 border border-cyan-500/20 animate-ping duration-[3000ms]" />
              <div className="absolute inset-2 rounded-full bg-cyan-500/20 border border-cyan-500/30 animate-pulse" />
              <div className="w-32 h-32 rounded-full bg-gradient-to-br from-slate-800 to-slate-900 border border-white/10 flex flex-col items-center justify-center shadow-2xl relative z-10">
                <span className="text-3xl font-mono font-light text-cyan-300 tracking-wider">
                  {Math.floor(activationStepTimeLeft / 60).toString().padStart(2, '0')}:{(activationStepTimeLeft % 60).toString().padStart(2, '0')}
                </span>
              </div>
            </div>

            <div className="flex flex-row justify-center gap-4 max-w-md mx-auto">
              <button
                onClick={() => {
                  setShowSessionModal(false);
                  setIsSessionTimerRunning(false);
                }}
                className="flex-1 bg-slate-800 border border-white/10 hover:bg-slate-700 text-white font-bold py-4 rounded-2xl text-sm transition cursor-pointer"
              >
                Cancelar
              </button>
              {isSessionTimerRunning ? (
                <button
                  onClick={() => setIsSessionTimerRunning(false)}
                  className="flex-1 bg-slate-700 border border-white/10 hover:bg-slate-600 text-white font-bold py-4 rounded-2xl text-sm transition cursor-pointer"
                >
                  Pausar
                </button>
              ) : (
                <button
                  onClick={() => setIsSessionTimerRunning(true)}
                  className="flex-1 bg-cyan-600 hover:bg-cyan-500 text-white font-bold py-4 rounded-2xl text-sm transition cursor-pointer shadow-lg shadow-cyan-500/20"
                >
                  Retomar
                </button>
              )}
              <button
                onClick={handleFinishSession}
                className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-4 rounded-2xl text-sm transition cursor-pointer shadow-lg shadow-emerald-500/20"
              >
                Concluir
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Session Feedback Modal */}
      {showSessionFeedback && currentSession && activeActivationConfig && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-[#030712]/90 backdrop-blur-md">
          <div className="bg-[#090f1d] border border-white/10 p-8 rounded-3xl w-full max-w-md shadow-2xl relative text-center">
            <div className="w-16 h-16 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="w-8 h-8" />
            </div>
            
            <h3 className="text-2xl font-bold text-white mb-2">Sessão Concluída</h3>
            <p className="text-sm text-slate-400 mb-8">O sistema registrou sua prática. Parabéns.</p>
            
            <div className="space-y-4 mb-8 text-left">
              <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block ml-1">Como você se sente agora?</label>
              
              <div className="space-y-2">
                {activeActivationConfig.feedbackOptions.map((opt) => (
                  <button
                    key={opt}
                    onClick={() => setSessionFeedbackInput(opt)}
                    className={`w-full text-left p-4 rounded-xl border transition-all ${
                      sessionFeedbackInput === opt
                        ? 'bg-cyan-500/10 border-cyan-500/50 text-cyan-300 ring-1 ring-cyan-500/30'
                        : 'bg-slate-900 border-white/5 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <div className="font-bold text-sm">{opt}</div>
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={handleSaveSessionFeedback}
              className="w-full bg-cyan-600 hover:bg-cyan-500 text-white font-bold py-4 rounded-xl text-sm transition cursor-pointer"
            >
              Registrar no Histórico
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
