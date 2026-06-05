/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import { 
  AtletaPerfil, 
  DiagnosticoScore, 
  DiarioRegistro, 
  TemporadaEvento, 
  ProtocoloUtilizacao, 
  RelatorioPosEvento, 
  ItemDocumentario,
  ChatMessage
} from './src/types';

dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;

// ==========================================
// SUPABASE CLIENT INITIALIZATION & CONFIG
// ==========================================

const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || '';
const isSupabaseActive = supabaseUrl.trim().length > 0 && supabaseAnonKey.trim().length > 0;
let supabase: any = null;

if (isSupabaseActive) {
  try {
    supabase = createClient(supabaseUrl, supabaseAnonKey);
    console.log('[O.N.D.A. Core Server] Supabase Client successfully initialized.');
  } catch (err) {
    console.error('[O.N.D.A. Core Server] Error initializing Supabase client:', err);
  }
} else {
  console.log('[O.N.D.A. Core Server Note] SUPABASE_URL and/or SUPABASE_ANON_KEY are empty. Using premium interactive fallback response rules and local sandbox database.');
}

// ==========================================
// OUT-OF-THE-BOX PREMIUM DATASETS (SEEDS)
// ==========================================

let atletaPerfil: AtletaPerfil = {
  id: 'atleta-joao-silva',
  nome: 'Gabriel "Trovão" Medina (Piloto O.N.D.A.)',
  email: 'medina.onda@onda.com',
  modalidade: 'Surf Pro (Challenger Series / CT Return Campaign)',
  rankingAtual: '11º no Challenger Series (CS) - Top 10 classificam-se para o CT',
  objetivoPrincipal: 'Classificação oficial para o CT (Championship Tour) da WSL na última etapa em Saquarema',
  fotoUrl: 'https://images.unsplash.com/photo-1502680390469-be75c86b636f?auto=format&fit=crop&q=80&w=400',
  historicoEsportivo: 'Atleta do CT por 4 temporadas. Resgatou o título de campeão de etapas de elite no Havaí. Passou por reabilitação emocional após lesão ligamentar no ombro direito durante competição crítica em Teahupo\'o.',
  patrocinadores: ['Red Bull', 'Volcom', 'Oakley', 'G-Shock', 'Pranchas Al Merrick'],
  equipeTecnica: {
    coachMental: 'Dr. Roberto Marques (Head Coach O.N.D.A.)',
    preparadorFisico: 'Paulo Amigo (Alta Performance Sul)',
    shaper: 'Beto Pranchas',
    empresario: 'Luiz Agostinho'
  },
  historicoEmocional: 'Ansiedade competitiva exacerbada após a lesão. Perfeccionismo extremo nas baterias. Dificuldade de reencontrar o estado de flow sob pressão de ondas inconsistentes ou notas polêmicas de juízes.',
  historicoLesoes: [
    'Lesão Ligamentar de Ombro em Teahupo\'o (2024)',
    'Estiramento de Tornozelo Esquerdo ao aterrissar de aéreo (2025)'
  ],
  linhaDoTempoCarreira: [
    { ano: '2021', titulo: 'Entrada no Championship Tour da WSL', descricao: 'Consolidação como um dos melhores freesurfers do país e entrada unânime na elite mundial.' },
    { ano: '2022', titulo: 'Vitória Histórica em J-Bay', descricao: 'Superou campeões mundiais com baterias perfeitas na África do Sul.' },
    { ano: '2024', titulo: 'A Queda do Ombro (Teahupo\'o)', descricao: 'Luxação séria no ombro direito que o forçou a abandonar o circuito e resultou em rebaixamento para o Challenger Series.' },
    { ano: '2025', titulo: 'Renascimento e Foco Mental', descricao: 'Foco total na readaptação psicológica com a metodologia de treinamento mental O.N.D.A.' },
    { ano: '2026', titulo: 'A Campanha do Retorno', descricao: 'Vitórias consistentes que o elevaram para a 11ª colocação, a uma etapa e um passo da vaga de volta à elite mundial.' }
  ]
};

let diagnosticoScores: DiagnosticoScore = {
  identidade: 8,
  flow: 6.5,
  presenca: 5.5,
  pressao: 7.0,
  recuperacao: 4.5,
  autoconfianca: 6.0,
  clareza: 5.0,
  motivacao: 9.0,
  ecologia: 8.5,
  legado: 9.0
};

let diarioRegistros: DiarioRegistro[] = [
  {
    id: 'd1',
    data: '2026-05-20',
    energia: 8,
    confianca: 8,
    clareza: 7,
    presenca: 6,
    motivacao: 9,
    ansiedade: 5,
    recuperacao: 6,
    comoEstouHoje: 'Treino produtivo de aéreos pela manhã. Sinto-me forte fisicamente, mas a proximidade do US Open em Huntington Beach gera leves palpitações à noite.'
  },
  {
    id: 'd2',
    data: '2026-05-25',
    energia: 7,
    confianca: 7,
    clareza: 6,
    presenca: 6,
    motivacao: 10,
    ansiedade: 6,
    recuperacao: 5,
    comoEstouHoje: 'O mar diminuiu bastante. Ansiedade subindo por não render bem em ondas pequenas. Sinto que não estou totalmente conectado no presente durante as sessões rápidas.'
  },
  {
    id: 'd3',
    data: '2026-05-28',
    energia: 6,
    confianca: 5,
    clareza: 5,
    presenca: 4,
    motivacao: 9,
    ansiedade: 7,
    recuperacao: 4,
    comoEstouHoje: 'Simulação de baterias hoje com atletas locais. Entrei em pânico na última onda que fechou rápido. Senti desconforto no ombro (fantasma mental da lesão antiga).'
  },
  {
    id: 'd4',
    data: '2026-06-01',
    energia: 8,
    confianca: 7,
    clareza: 8,
    presenca: 8,
    motivacao: 10,
    ansiedade: 4,
    recuperacao: 8,
    comoEstouHoje: 'Hoje testei o Protocolo RESET após um treino frustrante. O resultado foi impressionante. Minha mente acalmou e consegui focar na leitura da correnteza com alta clareza.'
  },
  {
    id: 'd5',
    data: '2026-06-04',
    energia: 9,
    confianca: 8.5,
    clareza: 8.5,
    presenca: 9,
    motivacao: 9.5,
    ansiedade: 3,
    recuperacao: 9,
    comoEstouHoje: 'Sessão épica ao entardecer. Utilizei o Protocolo de Flow antes de entrar na água e flui incrivelmente nas manobras de borda. Sentimento de união total com o oceano.'
  }
];

let temporadaEventos: TemporadaEvento[] = [
  {
    id: 'evt-1',
    titulo: 'Vans US Open of Surfing (Challenger Series)',
    tipo: 'campeonato',
    dataInicio: '2026-07-28',
    dataFim: '2026-08-04',
    localizacao: 'Huntington Beach, Califórnia',
    descricao: 'Competição crucial em ondas difíceis e flat. Necessidade de protocolos de RESET de foco rápidos entre baterias.',
    status: 'agendado'
  },
  {
    id: 'evt-2',
    titulo: 'Treino Técnico em G-Land',
    tipo: 'treino',
    dataInicio: '2026-06-12',
    dataFim: '2026-06-25',
    localizacao: 'G-Land, Java, Indonésia',
    descricao: 'Sessão intensiva de tubos em ondas pesadas de esquerda para retomar a audácia de drop vertical e reforço mental de ombros.',
    status: 'agendado'
  },
  {
    id: 'evt-3',
    titulo: 'Avaliação Médica de Ombro & Biomecânica',
    tipo: 'checkpoint',
    dataInicio: '2026-06-08',
    dataFim: '2026-06-08',
    localizacao: 'Clínica O.N.D.A., São Paulo',
    descricao: 'Verificar flexibilidade, ativação de manguito rotador e ressonância psicológica dos medos inconscientes pós-traumáticos.',
    status: 'agendado'
  },
  {
    id: 'evt-4',
    titulo: 'Corona Saquarema Pro (Challenger Series Final)',
    tipo: 'campeonato',
    dataInicio: '2026-10-12',
    dataFim: '2026-10-19',
    localizacao: 'Praia de Itaúna, Saquarema, Brasil',
    descricao: 'O grande teste decisivo. Penúltima ou última chance perante a torcida brasileira. Exige blindagem mental grau 10.',
    status: 'agendado'
  },
  {
    id: 'evt-5',
    titulo: 'Bonsoy Gold Coast Pro (Primeira Etapa CS)',
    tipo: 'campeonato',
    dataInicio: '2026-05-01',
    dataFim: '2026-05-08',
    localizacao: 'Snapper Rocks, Gold Coast, Austrália',
    descricao: 'Estreia da campanha. Sofreu derrota no Round de 32 devido à ansiedade sobre o ombro e más escolhas de ondas marcantes.',
    status: 'concluido',
    resultado: '17º Lugar (2200 pts)',
    correlacaoEmocional: 'Foco inicial excessivo na lesão pretérita atrapalhou o timing das séries marinhas.'
  },
  {
    id: 'evt-6',
    titulo: 'GWM Sydney Surf Pro (Segunda Etapa CS)',
    tipo: 'campeonato',
    dataInicio: '2026-05-13',
    dataFim: '2026-05-20',
    localizacao: 'Narrabeen, Sydney, Austrália',
    descricao: 'Melhor adaptação tática nacional. Aplicou respiração diafragmática pré-bateria.',
    status: 'concluido',
    resultado: '5ª Lugar (4740 pts)',
    correlacaoEmocional: 'Presença sólida gerou leituras cirúrgicas na maré baixa.'
  }
];

let protocolosUtilizacoes: ProtocoloUtilizacao[] = [
  {
    id: 'p-u-1',
    protocoloTipo: 'RESET',
    data: '2026-05-15 08:30',
    duracaoMinutos: 8,
    focoAntes: 4,
    focoDepois: 8,
    impactoEmocional: 'Dissipou a irritação com as notas dos juízes na bateria anterior do Sydney Pro e permitiu foco limpo.'
  },
  {
    id: 'p-u-2',
    protocoloTipo: 'FLOW',
    data: '2026-05-19 14:15',
    duracaoMinutos: 15,
    focoAntes: 6,
    focoDepois: 9.5,
    impactoEmocional: 'Sintonização visual de vácuos de onda perfeitos. Sensação de dilatação temporal.'
  },
  {
    id: 'p-u-3',
    protocoloTipo: 'PRESENCA',
    data: '2026-06-01 07:00',
    duracaoMinutos: 10,
    focoAntes: 5,
    focoDepois: 8,
    impactoEmocional: 'Aterramento tátil. Auxiliou a desviar o foco da lembrança persistente do acidente cirúrgico.'
  }
];

let relatoriosPosEventos: RelatorioPosEvento[] = [
  {
    id: 'rep-1',
    eventoId: 'evt-5',
    eventoNome: 'Bonsoy Gold Coast Pro',
    resultado: '17º Lugar',
    emocoesPre: 'Nervosismo excessivo, estômago travado na manhã do campeonato, medo latente de pancar o ombro na areia funda.',
    emocoesDurante: 'Urgência descuidada nas escolhas de ondas. Respiração curta, correndo de volta após cada aéreo sem analisar as séries secundárias.',
    emocoesPos: 'Frustração aguda. Sabor amargo de incapacidade, seguido de clareza de que o limite era puramente psicológico, não muscular.',
    aprendizados: 'A dor física sumiu, mas a cicatriz emocional governa o corpo. Preciso de um protocolo visual de ancoragem antes das baterias.',
    ajustesMindset: 'Mudar foco de "proteger o corpo" para "desbravar a mecânica das séries marés".',
    dataRegistro: '2026-05-09'
  },
  {
    id: 'rep-2',
    eventoId: 'evt-6',
    eventoNome: 'GWM Sydney Surf Pro',
    resultado: '5º Lugar',
    emocoesPre: 'Firmeza tática, ansiedade comedida, mas foco transformado em determinação fria. Respiração quadrada ativada na areia.',
    emocoesDurante: 'Freadas mentais reduzidas. Executou manobras na zona de impacto sem recuar o braço direito.',
    emocoesPos: 'Alívio produtivo. Confiança restaurada. Entendimento de que o surfe campeão ainda habita minha espinha dorsal.',
    aprendizados: 'O foco no presente neutraliza projeções catastróficas. Protocolo Presença reduziu os ruídos mentais da praia.',
    ajustesMindset: 'Consolidar rotinas repetitivas de aquecimento com neurofoco.',
    dataRegistro: '2026-05-21'
  }
];

let itemDocumentarios: ItemDocumentario[] = [
  {
    id: 'doc-1',
    titulo: 'O Resgate da Força Interior',
    descricao: 'Primeira sessão pós-cirúrgica de remada leve na Praia da Joaquina. Medo inicial de romper as costuras sumindo a cada braçada.',
    tipo: 'foto',
    mediaUrl: 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&q=80&w=600',
    data: '2025-01-15',
    categoria: 'Recuperação Física & Mental'
  },
  {
    id: 'doc-2',
    titulo: 'Retomando a Confiança Técnica',
    descricao: 'Vídeo da primeira batida crítica de backside conectando com segurança na junção. Comemoração com o preparador na areia.',
    tipo: 'video',
    mediaUrl: 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&q=80&w=600',
    data: '2025-03-22',
    categoria: 'Evolução Técnica'
  },
  {
    id: 'doc-3',
    titulo: 'Depoimento: Cicatrizes e Vitórias',
    descricao: '"A maior onda não foi em Teahupo\'o, foi dentro da minha cabeça, encarando o medo de nunca mais conseguir dropar um tubo vertical. O O.N.D.A. me devolveu o trilho."',
    tipo: 'depoimento',
    mediaUrl: '',
    data: '2025-11-10',
    categoria: 'Acompanhamento Psicológico'
  },
  {
    id: 'doc-4',
    titulo: 'O Quase no Top 10 em Narrabeen',
    descricao: 'Registro fotográfico das ondas épicas de Narrabeen que pavimentaram o retorno às quartas de final do Sydney Pro, acendendo o sinal verde no Challenger Series.',
    tipo: 'resultado',
    mediaUrl: 'https://images.unsplash.com/photo-1518156677180-95a2893f3e9f?auto=format&fit=crop&q=80&w=600',
    data: '2026-05-20',
    categoria: 'Resultados Históricos'
  }
];

let aiChatHistory: ChatMessage[] = [
  {
    id: 's1',
    role: 'model',
    text: 'Olá! Sou seu conselheiro neurológico e mentor mental de elite, O.N.D.A. AI. Como posso otimizar a sua atitude e modular o seu estado competitivo para as ondas de hoje?',
    timestamp: '10:00'
  }
];

// Content library data
const bibliotecaConteudos = [
  {
    id: 'c-1',
    titulo: 'Visualização Mental de Teahupo\'o',
    categoria: 'visualizacao',
    duracao: '12 min',
    thumbnailUrl: 'https://images.unsplash.com/photo-1505118380757-91f5f5632de0?auto=format&fit=crop&q=80&w=300',
    descricao: 'Ancoragem sensorial de drop e controle corporal em tubos rápidos de esquerda, ressignificando o medo.'
  },
  {
    id: 'c-2',
    titulo: 'Aterramento Tático do Surfista',
    categoria: 'meditacao',
    duracao: '8 min',
    thumbnailUrl: 'https://images.unsplash.com/photo-1519046904884-53103b34b206?auto=format&fit=crop&q=80&w=300',
    descricao: 'Exercício de presença somática na areia respirando junto ao ritmo das arrebentações marinhas.'
  },
  {
    id: 'c-3',
    titulo: 'Frequência Gamma para Reações Milissegundos',
    categoria: 'audio',
    duracao: '20 min',
    thumbnailUrl: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&q=80&w=300',
    descricao: 'Batidas binaurais estimuladoras de hiperfoco cognitivo, perfeitas para ativação pré-bateria instantânea.'
  },
  {
    id: 'c-4',
    titulo: 'Gestão da Derrota & Ressucitação Competitiva',
    categoria: 'aula',
    duracao: '45 min',
    thumbnailUrl: 'https://images.unsplash.com/photo-1517649763962-0c623066013b?auto=format&fit=crop&q=80&w=300',
    descricao: 'Masterclass exclusiva O.N.D.A. sobre como processar insatisfação nas notas e realocar energia vital.'
  },
  {
    id: 'c-5',
    titulo: 'Superando o Trauma de Lesões Graves',
    categoria: 'treinamento',
    duracao: '30 min',
    thumbnailUrl: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&q=80&w=300',
    descricao: 'Treinamento sobre reeducação proprioceptiva e eliminação dos reflexos de contração de defesa corporal.'
  }
];

// ==========================================
// VIRTUAL SECURE DATABASE FOR MULTI-USER SANDBOX MODES
// ==========================================

const userSessionData: Record<string, {
  profile: AtletaPerfil;
  scores: DiagnosticoScore;
  journals: DiarioRegistro[];
  events: TemporadaEvento[];
  protocols: ProtocoloUtilizacao[];
  reports: RelatorioPosEvento[];
  documentary: ItemDocumentario[];
}> = {};

function getUserData(userId: string) {
  if (!userId) userId = 'simulated-medina';
  if (!userSessionData[userId]) {
    userSessionData[userId] = {
      profile: { ...atletaPerfil, id: userId, nome: userId === 'simulated-medina' ? atletaPerfil.nome : 'Atleta Sincronizado' },
      scores: { ...diagnosticoScores },
      journals: JSON.parse(JSON.stringify(diarioRegistros)),
      events: JSON.parse(JSON.stringify(temporadaEventos)),
      protocols: JSON.parse(JSON.stringify(protocolosUtilizacoes)),
      reports: JSON.parse(JSON.stringify(relatoriosPosEventos)),
      documentary: JSON.parse(JSON.stringify(itemDocumentarios))
    };
  }
  return userSessionData[userId];
}

// ==========================================
// GEMINI API UTILITY SETUP
// ==========================================

let ai: GoogleGenAI | null = null;
const api_key = process.env.GEMINI_API_KEY;

if (api_key && api_key !== 'MY_GEMINI_API_KEY') {
  ai = new GoogleGenAI({
    apiKey: api_key,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build'
      }
    }
  });
  console.log('O.N.D.A. AI - Gemini client successfully initialized on the server.');
} else {
  console.warn('O.N.D.A. AI Warning: GEMINI_API_KEY not configured or has dummy value. Using premium interactive fallback response rules.');
}

// ==========================================
// API REST ENDPOINTS
// ==========================================

// Auth Status checking
app.get('/api/auth/config', (req, res) => {
  res.json({
    supabaseActive: isSupabaseActive,
    supabaseUrl: supabaseUrl ? `${supabaseUrl.substring(0, 15)}...` : null
  });
});

// Real / Simulated Auth Signup
app.post('/api/auth/signup', async (req, res) => {
  const { email, password, nome } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'E-mail e senha são obrigatórios.' });
  }

  if (isSupabaseActive) {
    try {
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) throw error;
      if (data?.user) {
        // Prepare initial elite profile row
        const profile = {
          id: data.user.id,
          nome: nome || email.split('@')[0],
          email: email,
          modalidade: 'Surf Pro (Challenger Series / CT Return Campaign)',
          ranking_atual: '11º no Challenger Series (CS) - Top 10 classificam-se para o CT',
          objetivo_principal: 'Classificação oficial para o Championship Tour da WSL',
          foto_url: 'https://images.unsplash.com/photo-1502680390469-be75c86b636f?auto=format&fit=crop&q=80&w=400',
          historico_esportivo: 'Atleta qualificado e sintonizado no ecossistema O.N.D.A.',
          patrocinadores: ['Red Bull', 'Volcom', 'Oakley', 'G-Shock'],
          equipe_tecnica: {
            coachMental: 'Dr. Roberto Marques (Head Coach O.N.D.A.)',
            preparadorFisico: 'Paulo Amigo',
            shaper: 'Beto Pranchas',
            empresario: 'Luiz Agostinho'
          },
          historico_emocional: 'Estabilidade cognitiva em processo ativo de refinamento neural.',
          historico_lesoes: ['Nenhuma lesão crítica ativa cadastrada'],
          linha_tempo_carreira: [
            { ano: '2026', titulo: 'Entrada Oficial no Ecossistema O.N.D.A.', descricao: 'Cadastrado e inicializado com biometrias inteligentes completas.' }
          ]
        };

        try {
          const { error: profErr } = await supabase.from('profiles').upsert(profile);
          if (profErr) {
            console.warn('[O.N.D.A. Database Warning] Erro ao persistir profile no Supabase:', profErr.message);
          }
        } catch (pe) {
          console.warn('Could not insert profile record in Supabase. Profiles table check failed.');
        }

        return res.json({ 
          message: 'Cadastro efetuado com sucesso no Supabase!', 
          user: { id: data.user.id, email: data.user.email, nome: profile.nome },
          supabase: true
        });
      }
    } catch (err: any) {
      return res.status(500).json({ error: err.message || 'Erro durante o cadastro no Supabase Auth.' });
    }
  }

  // Fallback / Sandbox local simulated user registration
  const cleanId = `uid-${email.replace(/[@.]/g, '-')}`;
  const userData = getUserData(cleanId);
  userData.profile.nome = nome || email.split('@')[0];
  userData.profile.email = email;

  res.json({
    message: 'Usuário cadastrado com sucesso no Sandbox em memória local!',
    user: { id: cleanId, email, nome: userData.profile.nome },
    supabase: false
  });
});

// Real / Simulated Auth Login
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'E-mail e senha são obrigatórios.' });
  }

  if (isSupabaseActive) {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      if (data?.user) {
        let nome = data.user.email?.split('@')[0] || 'Atleta ONDA';
        try {
          const { data: prof } = await supabase.from('profiles').select('nome').eq('id', data.user.id).maybeSingle();
          if (prof?.nome) nome = prof.nome;
        } catch (pe) {
          console.warn('Profiles table may not be bootstrapped yet.');
        }

        return res.json({
          message: 'Autenticado com sucesso via Supabase Auth!',
          user: { id: data.user.id, email: data.user.email, nome },
          session: data.session,
          supabase: true
        });
      }
    } catch (err: any) {
      return res.status(500).json({ error: err.message || 'E-mail ou senha incorretos via Supabase Auth.' });
    }
  }

  // Simulated Local Login fallback
  const cleanId = `uid-${email.replace(/[@.]/g, '-')}`;
  const userData = getUserData(cleanId);
  userData.profile.email = email;

  res.json({
    message: 'Sessão O.N.D.A. inicializada no Sandbox Local!',
    user: { id: cleanId, email, nome: userData.profile.nome },
    supabase: false
  });
});

// Profiles Endpoint
app.get('/api/profile', async (req, res) => {
  const userId = req.headers['x-user-id'] as string || 'simulated-medina';
  
  if (isSupabaseActive && userId !== 'simulated-medina') {
    try {
      const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
      if (!error && data) {
        return res.json(data);
      }
      
      // If table exists but empty, upsert a template copy for them
      if (!error) {
        const seedProf = { ...atletaPerfil, id: userId, email: userId + '@user.com' };
        await supabase.from('profiles').insert(seedProf);
        return res.json(seedProf);
      }
    } catch (e) {
      console.warn('Profiles table check err, falling back to Sandbox memory.', e);
    }
  }
  
  res.json(getUserData(userId).profile);
});

app.post('/api/profile', async (req, res) => {
  const userId = req.headers['x-user-id'] as string || 'simulated-medina';
  const updatedBody = req.body;

  if (isSupabaseActive && userId !== 'simulated-medina') {
    try {
      const { error } = await supabase.from('profiles').upsert({ ...updatedBody, id: userId });
      if (!error) {
        return res.json({ message: 'Perfil Elite sincronizado no Supabase.', profile: updatedBody });
      }
    } catch (e) {
      console.warn('Failed to upsert high-tier profile in Supabase. Updating local copy.');
    }
  }

  const userData = getUserData(userId);
  userData.profile = { ...userData.profile, ...updatedBody };
  res.json({ message: 'Perfil do atleta piloto atualizado com sucesso.', profile: userData.profile });
});

// Diagnostic Scores
app.get('/api/diagnostic', async (req, res) => {
  const userId = req.headers['x-user-id'] as string || 'simulated-medina';

  if (isSupabaseActive && userId !== 'simulated-medina') {
    try {
      const { data, error } = await supabase.from('diagnostics').select('*').eq('user_id', userId).maybeSingle();
      if (!error && data) {
        return res.json(data);
      }
    } catch (e) {
      console.warn('Supabase diagnostics table check failed, using sandbox');
    }
  }

  res.json(getUserData(userId).scores);
});

app.post('/api/diagnostic', async (req, res) => {
  const userId = req.headers['x-user-id'] as string || 'simulated-medina';
  const scoreInput = req.body;

  if (isSupabaseActive && userId !== 'simulated-medina') {
    try {
      const { error } = await supabase.from('diagnostics').upsert({
        user_id: userId,
        identidade: scoreInput.identidade,
        flow: scoreInput.flow,
        presenca: scoreInput.presenca,
        pressao: scoreInput.pressao,
        recuperacao: scoreInput.recuperacao,
        autoconfianca: scoreInput.autoconfianca,
        clareza: scoreInput.clareza,
        motivacao: scoreInput.motivacao,
        ecologia: scoreInput.ecologia,
        legado: scoreInput.legado
      }, { onConflict: 'user_id' });
      
      if (!error) {
        return res.json({ message: 'Score Neuroemocional sincronizado no Supabase.', scores: scoreInput });
      }
    } catch (e) {
      console.warn('Failed to save scores in Supabase diagnostics table.');
    }
  }

  const userData = getUserData(userId);
  userData.scores = { ...userData.scores, ...scoreInput };
  res.json({ message: 'Score Neuroemocional atualizado dinamicamente.', scores: userData.scores });
});

// Daily Journal
app.get('/api/journal', async (req, res) => {
  const userId = req.headers['x-user-id'] as string || 'simulated-medina';

  if (isSupabaseActive && userId !== 'simulated-medina') {
    try {
      const { data, error } = await supabase
        .from('journals')
        .select('*')
        .eq('user_id', userId)
        .order('data', { ascending: false });
      
      if (!error && data && data.length > 0) {
        const mapped = data.map((d: any) => ({
          id: d.id,
          data: d.data,
          energia: d.energia,
          confianca: d.confianca,
          clareza: d.clareza,
          presenca: d.presenca,
          motivacao: d.motivacao,
          ansiedade: d.ansiedade,
          recuperacao: d.recuperacao,
          comoEstouHoje: d.como_estou_hoje
        }));
        return res.json(mapped);
      }
    } catch (e) {
      console.warn('Supabase journals fetch error, falling back.');
    }
  }

  const sorted = [...getUserData(userId).journals].sort((a,b) => b.data.localeCompare(a.data));
  res.json(sorted);
});

app.post('/api/journal', async (req, res) => {
  const userId = req.headers['x-user-id'] as string || 'simulated-medina';
  const body = req.body;

  const novoRegistro: DiarioRegistro = {
    id: `d-${Date.now()}`,
    data: body.data || new Date().toISOString().split('T')[0],
    energia: Number(body.energia) || 5,
    confianca: Number(body.confianca) || 5,
    clareza: Number(body.clareza) || 5,
    presenca: Number(body.presenca) || 5,
    motivacao: Number(body.motivacao) || 5,
    ansiedade: Number(body.ansiedade) || 5,
    recuperacao: Number(body.recuperacao) || 5,
    comoEstouHoje: body.comoEstouHoje || '',
    audioMockUri: body.audioMockUri || undefined,
    videoMockUri: body.videoMockUri || undefined
  };

  if (isSupabaseActive && userId !== 'simulated-medina') {
    try {
      const { error } = await supabase.from('journals').insert({
        user_id: userId,
        data: novoRegistro.data,
        energia: novoRegistro.energia,
        confianca: novoRegistro.confianca,
        clareza: novoRegistro.clareza,
        presenca: novoRegistro.presenca,
        motivacao: novoRegistro.motivacao,
        ansiedade: novoRegistro.ansiedade,
        recuperacao: novoRegistro.recuperacao,
        como_estou_hoje: novoRegistro.comoEstouHoje
      });
      if (!error) {
        return res.json({ message: 'Diário sincronizado com o Supabase.', registro: novoRegistro });
      }
    } catch (e) {
      console.warn('Failed to insert journal inside Supabase table.', e);
    }
  }

  const userData = getUserData(userId);
  userData.journals.push(novoRegistro);
  res.json({ message: 'Diário registrado e compactado com sucesso.', registro: novoRegistro });
});

// Season Events
app.get('/api/events', async (req, res) => {
  const userId = req.headers['x-user-id'] as string || 'simulated-medina';

  if (isSupabaseActive && userId !== 'simulated-medina') {
    try {
      const { data, error } = await supabase.from('events').select('*').eq('user_id', userId);
      if (!error && data && data.length > 0) {
        const mapped = data.map((e: any) => ({
          id: e.id,
          titulo: e.titulo,
          tipo: e.tipo,
          dataInicio: e.data_inicio,
          dataFim: e.data_fim,
          localizacao: e.localizacao,
          descricao: e.descricao,
          status: e.status,
          resultado: e.resultado,
          correlacaoEmocional: e.correlacao_emocional
        }));
        return res.json(mapped);
      }
    } catch (e) {
      console.warn('Supabase events fetch error.');
    }
  }

  res.json(getUserData(userId).events);
});

app.post('/api/events', async (req, res) => {
  const userId = req.headers['x-user-id'] as string || 'simulated-medina';
  const body = req.body;

  const novoEvento: TemporadaEvento = {
    id: `evt-${Date.now()}`,
    titulo: body.titulo,
    tipo: body.tipo || 'treino',
    dataInicio: body.dataInicio || new Date().toISOString().split('T')[0],
    dataFim: body.dataFim || body.dataInicio || new Date().toISOString().split('T')[0],
    localizacao: body.localizacao || 'Mar Aberto',
    descricao: body.descricao || '',
    status: body.status || 'agendado',
    resultado: body.resultado || undefined,
    correlacaoEmocional: body.correlacaoEmocional || undefined
  };

  if (isSupabaseActive && userId !== 'simulated-medina') {
    try {
      const { error } = await supabase.from('events').insert({
        user_id: userId,
        titulo: novoEvento.titulo,
        tipo: novoEvento.tipo,
        data_inicio: novoEvento.dataInicio,
        data_fim: novoEvento.dataFim,
        localizacao: novoEvento.localizacao,
        descricao: novoEvento.descricao,
        status: novoEvento.status,
        resultado: novoEvento.resultado,
        correlacao_emocional: novoEvento.correlacaoEmocional
      });
      if (!error) {
        return res.json({ message: 'Campeonato planejado no Supabase.', evento: novoEvento });
      }
    } catch (e) {
      console.warn('Failed to insert event inside Supabase.');
    }
  }

  const userData = getUserData(userId);
  userData.events.push(novoEvento);
  res.json({ message: 'Planejamento de Temporada atualizado com sucesso.', evento: novoEvento });
});

// Protocols Usage
app.get('/api/protocols', async (req, res) => {
  const userId = req.headers['x-user-id'] as string || 'simulated-medina';

  if (isSupabaseActive && userId !== 'simulated-medina') {
    try {
      const { data, error } = await supabase.from('protocols_usage').select('*').eq('user_id', userId);
      if (!error && data && data.length > 0) {
        const mapped = data.map((p: any) => ({
          id: p.id,
          protocoloTipo: p.protocolo_tipo,
          data: p.data,
          duracaoMinutos: p.duracao_minutos,
          focoAntes: p.foco_antes,
          focoDepois: p.foco_depois,
          impactoEmocional: p.impacto_emocional
        }));
        return res.json(mapped);
      }
    } catch (e) {
      console.warn('Supabase protocols fetch error.');
    }
  }

  res.json(getUserData(userId).protocols);
});

app.post('/api/protocols', async (req, res) => {
  const userId = req.headers['x-user-id'] as string || 'simulated-medina';
  const body = req.body;

  const novoUso: ProtocoloUtilizacao = {
    id: `pu-${Date.now()}`,
    protocoloTipo: body.protocoloTipo || 'RESET',
    data: new Date().toISOString().replace('T', ' ').substring(0, 16),
    duracaoMinutos: Number(body.duracaoMinutos) || 10,
    focoAntes: Number(body.focoAntes) || 5,
    focoDepois: Number(body.focoDepois) || 5,
    impactoEmocional: body.impactoEmocional || 'Mente centrada e batimentos cardíacos otimizados.'
  };

  if (isSupabaseActive && userId !== 'simulated-medina') {
    try {
      const { error } = await supabase.from('protocols_usage').insert({
        user_id: userId,
        protocolo_tipo: novoUso.protocoloTipo,
        data: novoUso.data,
        duracao_minutos: novoUso.duracaoMinutos,
        foco_antes: novoUso.focoAntes,
        foco_depois: novoUso.focoDepois,
        impacto_emocional: novoUso.impactoEmocional
      });
      if (!error) {
        return res.json({ message: 'Sessão de protocolo sintonizada no Supabase.', uso: novoUso });
      }
    } catch (e) {
      console.warn('Failed to log protocol in Supabase.');
    }
  }

  const userData = getUserData(userId);
  userData.protocols.push(novoUso);
  res.json({ message: 'Protocolo neuroguiado registrado no banco mental.', uso: novoUso });
});

// Post Event Reports
app.get('/api/reports', async (req, res) => {
  const userId = req.headers['x-user-id'] as string || 'simulated-medina';

  if (isSupabaseActive && userId !== 'simulated-medina') {
    try {
      const { data, error } = await supabase.from('post_reports').select('*').eq('user_id', userId);
      if (!error && data && data.length > 0) {
        const mapped = data.map((r: any) => ({
          id: r.id,
          eventoId: r.evento_id,
          eventoNome: r.evento_nome,
          resultado: r.resultado,
          emocoesPre: r.emocoes_pre,
          emocoesDurante: r.emocoes_durante,
          emocoesPos: r.emocoes_pos,
          aprendizados: r.aprendizados,
          ajustesMindset: r.ajustes_mindset,
          dataRegistro: r.data_registro
        }));
        return res.json(mapped);
      }
    } catch (e) {
      console.warn('Supabase reports fetch error.');
    }
  }

  res.json(getUserData(userId).reports);
});

app.post('/api/reports', async (req, res) => {
  const userId = req.headers['x-user-id'] as string || 'simulated-medina';
  const body = req.body;

  const novoRelatorio: RelatorioPosEvento = {
    id: `rep-${Date.now()}`,
    eventoId: body.eventoId || 'custom',
    eventoNome: body.eventoNome || 'Bateria Customizada',
    resultado: body.resultado || 'N/A',
    emocoesPre: body.emocoesPre || '',
    emocoesDurante: body.emocoesDurante || '',
    emocoesPos: body.emocoesPos || '',
    aprendizados: body.aprendizados || '',
    ajustesMindset: body.ajustesMindset || '',
    dataRegistro: new Date().toISOString().split('T')[0]
  };

  if (isSupabaseActive && userId !== 'simulated-medina') {
    try {
      const { error } = await supabase.from('post_reports').insert({
        user_id: userId,
        evento_id: novoRelatorio.eventoId,
        evento_nome: novoRelatorio.eventoNome,
        resultado: novoRelatorio.resultado,
        emocoes_pre: novoRelatorio.emocoesPre,
        emocoes_durante: novoRelatorio.emocoesDurante,
        emocoes_pos: novoRelatorio.emocoesPos,
        aprendizados: novoRelatorio.aprendizados,
        ajustes_mindset: novoRelatorio.ajustesMindset,
        data_registro: novoRelatorio.dataRegistro
      });
      if (!error) {
        return res.json({ message: 'Relatório pós-evento guardado no Supabase.', relatorio: novoRelatorio });
      }
    } catch (e) {
      console.warn('Failed to insert report in Supabase.');
    }
  }

  const userData = getUserData(userId);
  userData.reports.push(novoRelatorio);
  res.json({ message: 'Relatório pós-bateria autogerado com sucesso.', relatorio: novoRelatorio });
});

// Documentary Timeline
app.get('/api/documentary', async (req, res) => {
  const userId = req.headers['x-user-id'] as string || 'simulated-medina';

  if (isSupabaseActive && userId !== 'simulated-medina') {
    try {
      const { data, error } = await supabase.from('documentary').select('*').eq('user_id', userId).order('data', { ascending: false });
      if (!error && data && data.length > 0) {
        const mapped = data.map((d: any) => ({
          id: d.id,
          titulo: d.titulo,
          descricao: d.descricao,
          tipo: d.tipo,
          mediaUrl: d.media_url,
          data: d.data,
          categoria: d.categoria
        }));
        return res.json(mapped);
      }
    } catch (e) {
      console.warn('Supabase documentary fetch error.');
    }
  }

  const sorted = [...getUserData(userId).documentary].sort((a,b) => b.data.localeCompare(a.data));
  res.json(sorted);
});

app.post('/api/documentary', async (req, res) => {
  const userId = req.headers['x-user-id'] as string || 'simulated-medina';
  const body = req.body;

  const novoItem: ItemDocumentario = {
    id: `doc-${Date.now()}`,
    titulo: body.titulo || 'Nova Memória de Jornada',
    descricao: body.descricao || '',
    tipo: body.tipo || 'foto',
    mediaUrl: body.mediaUrl || 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&q=80&w=600',
    data: body.data || new Date().toISOString().split('T')[0],
    categoria: body.categoria || 'Geral'
  };

  if (isSupabaseActive && userId !== 'simulated-medina') {
    try {
      const { error } = await supabase.from('documentary').insert({
        user_id: userId,
        titulo: novoItem.titulo,
        descricao: novoItem.descricao,
        tipo: novoItem.tipo,
        media_url: novoItem.mediaUrl,
        data: novoItem.data,
        categoria: novoItem.categoria
      });
      if (!error) {
        return res.json({ message: 'Memória visual integrada ao Supabase.', item: novoItem });
      }
    } catch (e) {
      console.warn('Failed to insert documentary row inside Supabase.');
    }
  }

  const userData = getUserData(userId);
  userData.documentary.push(novoItem);
  res.json({ message: 'Nova memória embaçada no documentário geral secular.', item: novoItem });
});

// Contents library
app.get('/api/contents', (req, res) => {
  res.json(bibliotecaConteudos);
});


// ==========================================
// INTELLIGENT AI ENDPOINTS (O.N.D.A. AI)
// ==========================================

// Chat interface
app.post('/api/ai/chat', async (req, res) => {
  const promptUser = req.body.prompt;
  const chatMessages: ChatMessage[] = req.body.history || [];

  if (!promptUser) {
    return res.status(400).json({ error: 'O prompt do usuário é obrigatório.' });
  }

  // Inject athlete state into Gemini contextual training
  const systemInstruction = `Você é o O.N.D.A. AI, o assistente neural de inteligência artificial de elite integrado à plataforma O.N.D.A. (Otimização Neuroemocional de Desempenho Atlético).
Você assessora psicologicamente esportistas de alto calibre de forma premium, científica, motivadora e extremamente incisiva.
Seu estilo mescla os conceitos de neurociência, respiração tática, foco visual (F1 e Whoop), clareza de fluxo mental (Notion), e união instintiva do surfe/esporte extremo (Red Bull).
Não seja clichê; use terminologias precisas como "Ancoragem somática", "Binaurais Gamma", "Ressonância pós-lesão de ombro", "Foco no presente", "Reset emocional sub-bateria".

DADOS ATUAIS DO ATLETA PILOTO:
- Atleta: ${atletaPerfil.nome}
- Modalidade: ${atletaPerfil.modalidade}
- Objetivo: ${atletaPerfil.objetivoPrincipal}
- Ranking: ${atletaPerfil.rankingAtual}
- Histórico emotivo: ${atletaPerfil.historicoEmocional}
- Ombro lesionado: ${atletaPerfil.historicoLesoes.join(', ')}
- Scores Neuroemocionais Recentes: Identidade: ${diagnosticoScores.identidade}, Flow: ${diagnosticoScores.flow}, Presença: ${diagnosticoScores.presenca}, Recuperação: ${diagnosticoScores.recuperacao}, Autoconfiança: ${diagnosticoScores.autoconfianca}, Clareza: ${diagnosticoScores.clareza}

Últimos registros de Diários:
${diarioRegistros.slice(-3).map(d => `- Data ${d.data}: Energia=${d.energia}, Confiança=${d.confianca}, Presença=${d.presenca}, Ansiedade=${d.ansiedade}, Descrição="${d.comoEstouHoje}"`).join('\n')}

Responda sempre com sofisticação em Português do Brasil de forma concisa e incrivelmente profissional.`;

  try {
    if (ai) {
      // Reconstruct conversation messages for API
      const contents = chatMessages.map(m => ({
        role: m.role,
        parts: [{ text: m.text }]
      }));
      // Append newest user message
      contents.push({
        role: 'user',
        parts: [{ text: promptUser }]
      });

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: contents,
        config: {
          systemInstruction: systemInstruction,
          temperature: 0.7,
        }
      });

      const resultText = response.text || 'Desculpe, não consegui sintetizar uma resposta ideal no momento.';
      return res.json({ response: resultText });
    } else {
      // PREMIUM INTERACTIVE RULE MOCK FALLBACK (no api key configured)
      const lowercasePrompt = promptUser.toLowerCase();
      let reply = 'Estou monitorando seu córtex pré-frontal e sintonizando as correntes do Challenger Series. ';
      
      if (lowercasePrompt.includes('lesão') || lowercasePrompt.includes('ombro')) {
        reply += 'Percebo o padrão cinestésico do seu ombro em seus diários anteriores. O fantasma mental da dor costuma contrair o trapézio direito milissegundos antes da remada. Recomendo ativar o **Protocolo RESET** respiratório imediato de 5 ciclos antes de deitar hoje, garantindo oxigenação tecidual e descompressão de amígdala.';
      } else if (lowercasePrompt.includes('ansiedade') || lowercasePrompt.includes('pressão') || lowercasePrompt.includes('ranking')) {
        reply += 'Sua confiança variou nos registros recentes de Snapper Rocks para Sydney. O 11º lugar incomoda pelo linear técnico do G-10, mas lembre-se: a ansiedade é energia de preparação buscando destino rápido. Utilize o **Protocolo PRESENÇA** ao acordar para ancorar as plantas dos pés na areia molhada e manter os olhos no horizonte antes de ingressar no mar.';
      } else if (lowercasePrompt.includes('flow') || lowercasePrompt.includes('performance')) {
        reply += 'Para entrar na zona de frequência Alpha a 12Hz facilitadora de fluxo instintivo, ouça o áudio de "Visualização Mental de Teahupo\'o" e estimule o canal de ativação de manguito. O estado ideal de fluxo ocorre quando a dificuldade da maré e sua competência consciente estão perfeitamente equiparadas.';
      } else {
        reply += 'Analisando sua telemetria emocional das últimas 2 semanas, observo que sua motivação manteve-se firme em 9.5, embora a clareza tenha flutuado devido à fadiga residual dos treinos de aéreo. Minha sugestão prioritária é manter o diário atualizado e rodar o **Protocolo FLOW** na rampa de entrada de Saquarema. Qual outro ponto do seu mapa comportamental devemos calibrar agora?';
      }
      return res.json({ response: reply });
    }
  } catch (error: any) {
    console.error('Gemini API Error in chat route:', error);
    res.status(500).json({ 
      error: 'Erro na geração da IA ONDAAI.', 
      details: error.message,
      response: 'Olá, atleta piloto! Identifiquei oscilações marginais de conectividade. Contudo, analisando seus últimos logbooks, observo que sua Presença subiu para 9.0 após aplicar o Protocolo FLOW na última quinta-feira. Recomendo manter vigília contra a ansiedade subjacente.'
    });
  }
});

// Advanced Telemetry Analysis (Module 12 & 6 Metrics output)
app.post('/api/ai/analyze', async (req, res) => {
  // Analyze current journals of the pilot
  const logsCount = diarioRegistros.length;
  const sumEnergia = diarioRegistros.reduce((acc, d) => acc + d.energia, 0);
  const sumConfianca = diarioRegistros.reduce((acc, d) => acc + d.confianca, 0);
  const sumPresenca = diarioRegistros.reduce((acc, d) => acc + d.presenca, 0);
  const sumRecuperacao = diarioRegistros.reduce((acc, d) => acc + d.recuperacao, 0);
  const sumAnsiedade = diarioRegistros.reduce((acc, d) => acc + d.ansiedade, 0);

  const avgEnergia = (sumEnergia / logsCount).toFixed(1);
  const avgConfianca = (sumConfianca / logsCount).toFixed(1);
  const avgPresenca = (sumPresenca / logsCount).toFixed(1);
  const avgRecuperacao = (sumRecuperacao / logsCount).toFixed(1);
  const avgAnsiedade = (sumAnsiedade / logsCount).toFixed(1);

  // Compute calculated values
  const hasConfidenceDrop = diarioRegistros.length >= 3 && 
    (diarioRegistros[diarioRegistros.length - 1].confianca < diarioRegistros[diarioRegistros.length - 2].confianca);

  const systemPrompt = `Você é o sistema analítico O.N.D.A. AI. Analise este sumário de diários recentes de um surfista profissional e gere um relatório neurológico estruturado no formato JSON estrito em Português do Brasil.
  
  MÉTRICAS ATUAIS MÉDIAS DO ATLETA:
  - Dias com registros: ${logsCount}
  - Média Energia: ${avgEnergia}/10
  - Média Confiança: ${avgConfianca}/10
  - Média Presença: ${avgPresenca}/10
  - Média Recuperação Mental: ${avgRecuperacao}/10
  - Média Ansiedade Percebida: ${avgAnsiedade}/10
  - Registros de texto do Atleta piloto: 
    ${diarioRegistros.map((d, i) => `[Dia ${i+1}]: "${d.comoEstouHoje}"`).join('\n')}

  Retorne EXCLUSIVAMENTE um objeto JSON exatamente de acordo com esta estrutura (sem mais nenhum texto fora do bloco JSON):
  {
    "resumoEmocional": "Breve frase descrevendo a saúde mental recente do surfista.",
    "riscoDetectado": "Caso haja fadiga ou queda de confiança. Exemplo: 'Aviso: Sua confiança acumulativa flutuou 15% nos últimos 3 treinos small-size.' ou 'Estabilidade tática sob forte maré.'",
    "insights": [
      "Insight científico sobre o ombro ou foco",
      "Insight comportamental"
    ],
    "protocoloSugerido": "FLOW | PRESENCA | RESET",
    "protocoloRazao": "Justificativa neurológica do porquê esse protocolo foi escolhido.",
    "tempoMedioRecuperacaoHoras": 12,
    "indicePresencaCalculado": 75,
    "indiceFlowCalculado": 68
  }`;

  try {
    if (ai) {
      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: systemPrompt,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.2,
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              resumoEmocional: { type: Type.STRING },
              riscoDetectado: { type: Type.STRING },
              insights: {
                type: Type.ARRAY,
                items: { type: Type.STRING }
              },
              protocoloSugerido: { type: Type.STRING },
              protocoloRazao: { type: Type.STRING },
              tempoMedioRecuperacaoHoras: { type: Type.INTEGER },
              indicePresencaCalculado: { type: Type.INTEGER },
              indiceFlowCalculado: { type: Type.INTEGER }
            },
            required: [
              'resumoEmocional', 'riscoDetectado', 'insights', 
              'protocoloSugerido', 'protocoloRazao', 
              'tempoMedioRecuperacaoHoras', 'indicePresencaCalculado', 'indiceFlowCalculado'
            ]
          }
        }
      });

      const parsedJSON = JSON.parse(response.text || '{}');
      return res.json(parsedJSON);
    } else {
      // Fallback premium mock analysis response JSON directly
      const mockResult = {
        resumoEmocional: "Observa-se resiliência ativa em ascensão física. Contudo, há uma sutil retenção de contração reflexa por conta do receio residual do ombro direito nas manobras pesadas.",
        riscoDetectado: hasConfidenceDrop 
          ? "Atenção: Identificamos queda de 20% na autoconfiança de tomada de séries sob correntezas frias." 
          : "Alinhamento ideal. Sinais de acomodação tática excelentes nos últimos 2 dias com aumento de 35% na oxigenação cerebral.",
        insights: [
          "O trauma muscular de Teahupo\'o persiste como memória reflexa nos trajetos neurais do manguito rotador. O cérebro antecipa o impacto tensionando o braço direito.",
          "O diário aponta que o mar pequeno emSnapper Rocks gerou episódios temporários de tédio frustrado, enquanto ondas consistentes engajaram o atleta em flow no dia 04/06."
        ],
        protocoloSugerido: "RESET",
        protocoloRazao: "Necessidade de descontaminação dos medos corporais adquiridos que induzem a respiração clavicular alta. O RESET reordena o sistema nervoso parassimpático.",
        tempoMedioRecuperacaoHoras: 18,
        indicePresencaCalculado: 82,
        indiceFlowCalculado: 74
      };
      return res.json(mockResult);
    }
  } catch (error: any) {
    console.error('Gemini API Error in analyze endpoint:', error);
    res.json({
      resumoEmocional: "Estabilidade neuropsicológica preservada com foco reativo ativado.",
      riscoDetectado: "Sua confiança manteve-se resiliente com variação saudável.",
      insights: [
        "Sua ativação parassimpática aumentou expressivamente após adotar respirações profundas.",
        "Reflexo motor do ombro direito está em processo ativo de liberação de estresse celular."
      ],
      protocoloSugerido: "FLOW",
      protocoloRazao: "Recomendado para otimizar a dilatação de segundos de foco nas ondas rápidas.",
      tempoMedioRecuperacaoHoras: 16,
      indicePresencaCalculado: 78,
      indiceFlowCalculado: 70
    });
  }
});

// ==========================================
// VITE AND STATIC ASSETS HANDLERS
// ==========================================

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    // SPA fallbacks - use app.get('*', ...) for Express v4 compatible serving
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[O.N.D.A. Core Server] Running on http://0.0.0.0:${PORT} in ${process.env.NODE_ENV || 'development'} mode.`);
  });
}

startServer();
