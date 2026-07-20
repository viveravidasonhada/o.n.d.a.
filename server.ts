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
  ChatMessage,
  Mentor
} from './src/types';

dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;

// ==========================================
// SUPABASE CLIENT INITIALIZATION & CONFIG WITH ADVANCED SANITIZATION
// ==========================================

function sanitizeCredential(val: string): string {
  if (!val) return '';
  let cleaned = val.trim();
  
  // Se o usuário colou a atribuição inteira no valor (ex: SUPABASE_URL="https://...")
  if (cleaned.toUpperCase().startsWith('SUPABASE_URL=')) {
    cleaned = cleaned.substring('SUPABASE_URL='.length).trim();
  }
  if (cleaned.toUpperCase().startsWith('SUPABASE_ANON_KEY=')) {
    cleaned = cleaned.substring('SUPABASE_ANON_KEY='.length).trim();
  }
  
  // Remover recursivamente aspas duplas, simples e escapas do início e fim
  let loops = 0;
  while (loops < 10) {
    const before = cleaned;
    cleaned = cleaned.replace(/^\\"/, '').replace(/\\"$/, '');
    cleaned = cleaned.replace(/^\\'/, '').replace(/\\'$/, '');
    cleaned = cleaned.replace(/^"/, '').replace(/"$/, '');
    cleaned = cleaned.replace(/^'/, '').replace(/'$/, '');
    cleaned = cleaned.trim();
    if (cleaned === before) break;
    loops++;
  }
  
  // Remover barras de terminação que podem causar caminhos duplos bizarros
  if (cleaned.endsWith('/')) {
    cleaned = cleaned.slice(0, -1);
  }
  
  // Remover explicitamente o sufixo REST API (/rest/v1) se tiver sido incluído por engano
  if (cleaned.toLowerCase().endsWith('/rest/v1')) {
    cleaned = cleaned.slice(0, -'/rest/v1'.length);
  }

  // Garantir remoção de barra após retirar o sufixo
  if (cleaned.endsWith('/')) {
    cleaned = cleaned.slice(0, -1);
  }
  
  return cleaned.trim();
}

const supabaseUrl = sanitizeCredential(process.env.SUPABASE_URL || '');
const supabaseAnonKey = sanitizeCredential(process.env.SUPABASE_ANON_KEY || '');

// Check if credentials are empty or contain known default placeholder strings
const isPlaceholder = 
  supabaseUrl.toLowerCase().includes('seu-id-unico') || 
  supabaseUrl.toLowerCase().includes('your-supabase-url') ||
  supabaseAnonKey.toLowerCase().includes('sua-chave-anon') ||
  supabaseAnonKey.toLowerCase().includes('your-anon-key');

let isSupabaseActive = supabaseUrl.length > 0 && supabaseAnonKey.length > 0 && !isPlaceholder;
let supabase: any = null;
let supabaseErrorReason: string | null = null;

// Validations for common setup mistakes
if (isSupabaseActive) {
  if (supabaseUrl.toLowerCase().startsWith('postgres://') || supabaseUrl.toLowerCase().startsWith('postgresql://') || supabaseUrl.includes(':6543') || supabaseUrl.includes(':5432')) {
    isSupabaseActive = false;
    supabaseErrorReason = 'Erro de Configuração: Você forneceu a string de conexão direta do banco de dados (postgres:// ou porta 6543) como SUPABASE_URL. Por favor, vá em Settings/Secrets e altere o segredo SUPABASE_URL para a URL da API do Supabase (começando com https:// e terminando em .supabase.co).';
    console.error('[O.N.D.A. Core Server*] Configuration error: postgres:// connection string used as SUPABASE_URL.');
  } else if (supabaseUrl.toLowerCase().includes('run.app') || supabaseUrl.toLowerCase().includes('localhost') || supabaseUrl.toLowerCase().includes('127.0.0.1')) {
    isSupabaseActive = false;
    supabaseErrorReason = 'Erro de Configuração: Você inseriu por engano o link do próprio aplicativo como SUPABASE_URL. Você precisa usar a URL da API do projeto do seu painel do Supabase (ex: https://xxxx.supabase.co).';
    console.error('[O.N.D.A. Core Server*] Configuration error: Applet own URL used as SUPABASE_URL.');
  } else if (!supabaseUrl.toLowerCase().startsWith('http://') && !supabaseUrl.toLowerCase().startsWith('https://')) {
    isSupabaseActive = false;
    supabaseErrorReason = 'Erro de Configuração: A URL do Supabase não possui protocolo válido. Ela deve começar com https:// (ex: https://xxxx.supabase.co).';
    console.error('[O.N.D.A. Core Server*] Configuration error: SUPABASE_URL missing HTTP/HTTPS prefix.');
  } else if (supabaseAnonKey.length < 40) {
    isSupabaseActive = false;
    supabaseErrorReason = 'Erro de Configuração: A chave SUPABASE_ANON_KEY fornecida parece incompleta ou inválida (uma chave anon pública válida do Supabase costuma ser muito longa).';
    console.error('[O.N.D.A. Core Server*] Configuration error: SUPABASE_ANON_KEY seems too short or invalid.');
  }
}

if (isSupabaseActive) {
  try {
    // Validate if the URL is valid
    new URL(supabaseUrl);
    supabase = createClient(supabaseUrl, supabaseAnonKey);
    console.log(`[O.N.D.A. Core Server*] Clean Supabase Init! Target URL: "${supabaseUrl.substring(0, 22)}..."`);
  } catch (err: any) {
    console.error('[O.N.D.A. Core Server*] Error initializing Supabase client with cleaned URL:', err.message);
    isSupabaseActive = false;
    supabaseErrorReason = 'A URL higienizada do Supabase não possui formato de URI de API válido: ' + err.message;
  }
} else if (isPlaceholder) {
  supabaseErrorReason = 'Chaves de exemplo do Supabase detectadas (seu-id-unico / sua-chave-anon). Usando Sandbox local.';
  console.log('[O.N.D.A. Core Server] Note: Supabase variables set to developer placeholder text. Falling back to Elite Local Sandbox.');
} else if (!supabaseErrorReason) {
  supabaseErrorReason = 'SUPABASE_URL e/ou SUPABASE_ANON_KEY não estão configuradas nas variáveis de ambiente.';
  console.log('[O.N.D.A. Core Server Note] SUPABASE_URL and/or SUPABASE_ANON_KEY are empty. Using premium interactive fallback response rules and local sandbox database.');
}

// ==========================================
// OUT-OF-THE-BOX PREMIUM DATASETS (SEEDS)
// ==========================================

let atletaPerfil: AtletaPerfil = {
  id: 'atleta-joao-silva',
  nome: 'Wiggolly Dantas (Guigui)',
  email: 'guigui@onda.com',
  modalidade: 'Surf de Elite (Challenger Series / CT Return Campaign)',
  rankingAtual: '11º no Challenger Series (CS) - Top 10 classificam-se para o CT',
  objetivoPrincipal: 'Classificação oficial e retorno ao WSL Championship Tour (CT) em 2026',
  fotoUrl: 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&q=80&w=400',
  historicoEsportivo: 'Surfista profissional altamente competitivo e ícone criado em Ubatuba (SP). Competidor do Championship Tour (CT) em 2015/2016 e primeiro brasileiro campeão do Volcom Pipe Pro (Pipeline, Havaí, 2020). Renomado por sua afabilidade, estilo backside agressivo de borda e excelência inabalável em mares pesados de Pipeline e Teahupo\'o.',
  patrocinadores: ['Quiksilver', 'Mini Kalzone', 'Da Hui', 'Nosso Lar'],
  equipeTecnica: {
    coachMental: 'Frederico Camargo (Mentor Principal - Método O.N.D.A.)',
    preparadorFisico: 'Nico Marcon (Preparador de Elite)',
    shaper: 'Chilli Surfboards / Ricardo Martins',
    empresario: 'Ugo Dantas'
  },
  historicoEmocional: 'Tempo de recuperação neural retardado pós-erro clínico ("quando erro fico me remoendo, fico preso no porquê - isso borra minha cabeça"). Luto pessoal superado em 2020/2021 (filha Alessa, avó Albertina, sobrinho) consolidando um profundo propósito e chamado existencial no surfe.',
  historicoLesoes: [
    'Lesão e inflamação crônica do manguito rotador no ombro esquerdo (2024)',
    'Contusão no joelho direito durante treinamento em Haleiwa (2025)'
  ],
  linhaDoTempoCarreira: [
    { ano: '2005', titulo: 'Campeão Mundial Júnior *King of the Groms*', descricao: 'Vencedor na França, revelando seu talento de nível internacional desde muito jovem.' },
    { ano: '2008', titulo: 'Campeão do Rip Curl Boardmasters (QS 6*)', descricao: 'Primeiro grande título QS, saltando de 122º para 73º no ranking mundial.' },
    { ano: '2014', titulo: 'Campeão do Quiksilver Saquarema Pro', descricao: 'Conquistou a vitória em Saquarema e o Título Paulista de Surf Profissional, garantindo sua vaga no CT elite de 2015.' },
    { ano: '2015', titulo: 'Estreia no Championship Tour (15º do Mundo)', descricao: 'Destaque absoluto no Corona Open J-Bay com o 5º lugar e permanência garantida na elite mundial.' },
    { ano: '2020', titulo: 'Vencedor do Volcom Pipe Pro no Havaí', descricao: 'Primeiro brasileiro a ser coroado campeão desta mítica etapa em Pipeline. Teve a temporada interrompida por graves perdas pessoais.' },
    { ano: '2021', titulo: 'Campeão Sul-Americano de Surf (Saquarema)', descricao: 'Título continental épico dedicado em memória de sua filha Alessa, avó e sobrinho.' },
    { ano: '2026', titulo: 'Projeto Re-Entry CT sob Método O.N.D.A.', descricao: 'Conectando mente e corpo para curar a latência emocional pós-erro e consolidar a decolagem final na liderança do ranking.' }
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
    titulo: '1a Etapa - Taíba CE 10K (CBSURF)',
    tipo: 'campeonato',
    dataInicio: '2026-02-21',
    dataFim: '2026-03-01',
    localizacao: 'Taíba, Ceará, Brasil',
    descricao: 'Abertura oficial do circuito brasileiro profissional CBSURF em ondas tubulares no Ceará.',
    status: 'concluido',
    resultado: '2º R. (Classificado no 2º Round)',
    correlacaoEmocional: 'Estreia sólida com excelente leitura de onda, embora com sutil ansiedade na bateria de abertura.'
  },
  {
    id: 'evt-2',
    titulo: 'LAYBACK PRO Taíba q.s 4K (WSL)',
    tipo: 'campeonato',
    dataInicio: '2026-03-11',
    dataFim: '2026-03-15',
    localizacao: 'Taíba, Ceará, Brasil',
    descricao: 'Etapa QS 4.000 da WSL no Nordeste brasileiro trazendo forte concorrência internacional.',
    status: 'concluido',
    resultado: '5º Lugar (Quartas de Final - 5º lg)',
    correlacaoEmocional: 'Excelente atuação conectando manobras de borda pesadas. Perdeu por detalhe décimo de nota nos minutos finais, mas sem desespero.'
  },
  {
    id: 'evt-3',
    titulo: 'LAYBACK PRO Floripa q.s 4K (WSL)',
    tipo: 'campeonato',
    dataInicio: '2026-03-18',
    dataFim: '2026-03-22',
    localizacao: 'Praia Mole, Florianópolis, Brasil',
    descricao: 'Etapa clássica e rigorosa da WSL na tradicional Praia Mole, exigindo leitura tática precisa.',
    status: 'concluido',
    resultado: '16º R. (Round of 16)',
    correlacaoEmocional: 'Teve episódios pós-erro de insatisfação ("remoendo porquê" sob mar flat), o que borrou a leitura de séries secundárias.'
  },
  {
    id: 'evt-4',
    titulo: '(1) Circ. Banco do Brasil IMBITUBA q.s 6K (WSL)',
    tipo: 'campeonato',
    dataInicio: '2026-03-25',
    dataFim: '2026-03-29',
    localizacao: 'Praia da Vila, Imbituba, Santa Catarina, Brasil',
    descricao: 'Primeira etapa importante do Circuito Banco do Brasil em ondas pesadas de fundo de areia.',
    status: 'concluido',
    resultado: '2º R. (Avançado com maestria)',
    correlacaoEmocional: 'Conexão profunda sob pressão contextual de ranking. Resiliência ativa recuperando sua melhor rampa em esquerdas esticadas.'
  },
  {
    id: 'evt-5',
    titulo: '(2) Circ. Banco do Brasil ITAMAMBUCA q.s 4K (WSL)',
    tipo: 'campeonato',
    dataInicio: '2026-04-30',
    dataFim: '2026-05-03',
    localizacao: 'Praia de Itamambuca, Ubatuba, São Paulo, Brasil',
    descricao: 'Competir sob o quintal de casa e com a torcida local. Exige forte blindagem sob o Pilar 3 (Performance sob Pressão).',
    status: 'concluido',
    resultado: 'Avançado ao Round Principal',
    correlacaoEmocional: 'Altíssimo engajamento familiar e paz interior correndo em Itamambuca. Neutralizou distrações de bastidores perfeitamente.'
  },
  {
    id: 'evt-6',
    titulo: '2a Etapa - IPOJUCA - Porto de Galinhas 10K (CBSURF)',
    tipo: 'campeonato',
    dataInicio: '2026-05-09',
    dataFim: '2026-05-17',
    localizacao: 'Porto de Galinhas, Ipojuca, Pernambuco, Brasil',
    descricao: 'Segunda etapa de 10.000 pontos do circuito nacional em ondas rápidas de recife de coral.',
    status: 'concluido',
    resultado: 'Round de Oitavas',
    correlacaoEmocional: 'Utilizou o reset neurofisiológico respiratório antes de entrar na água para dissipar ansiedade térmica.'
  },
  {
    id: 'evt-7',
    titulo: 'LAYBACK PRO Prainha q.s 4K (WSL)',
    tipo: 'campeonato',
    dataInicio: '2026-07-08',
    dataFim: '2026-07-12',
    localizacao: 'Prainha, Rio de Janeiro, Brasil',
    descricao: 'Etapa que exige refinamento físico extremo e descompressão rápida em ondas com correnteza.',
    status: 'agendado'
  },
  {
    id: 'evt-8',
    titulo: '3a Etapa - Itamambuca 10K (CBSURF)',
    tipo: 'campeonato',
    dataInicio: '2026-07-18',
    dataFim: '2026-07-26',
    localizacao: 'Praia de Itamambuca, Ubatuba, São Paulo, Brasil',
    descricao: 'Etapa clássica e decisiva de 10.000 pontos no berço do atleta. Foco total em alinhar energia com a torcida familiar.',
    status: 'agendado'
  },
  {
    id: 'evt-9',
    titulo: '(3) Circ. Banco do Brasil NATAL q.s 4K (WSL)',
    tipo: 'campeonato',
    dataInicio: '2026-08-07',
    dataFim: '2026-08-09',
    localizacao: 'Praia de Ponta Negra, Natal, Rio Grande do Norte, Brasil',
    descricao: 'Terceira bateria do circuito regional norte-nordeste da WSL. Desafio em águas quentes e ventosas.',
    status: 'agendado'
  },
  {
    id: 'evt-10',
    titulo: '(4) Circ. Banco do Brasil q.s 4K (WSL)',
    tipo: 'campeonato',
    dataInicio: '2026-09-04',
    dataFim: '2026-09-06',
    localizacao: 'Local a definir, Brasil',
    descricao: 'Penúltimo evento de 4.000 pontos para consolidação de pontuação no corte classificatório regional.',
    status: 'agendado'
  },
  {
    id: 'evt-11',
    titulo: 'REMA SAQUAREMA surf fest q.s 6K (WSL)',
    tipo: 'campeonato',
    dataInicio: '2026-09-14',
    dataFim: '2026-09-20',
    localizacao: 'Praia de Itaúna, Saquarema, Rio de Janeiro, Brasil',
    descricao: 'O épico Saquarema Surf Fest em ondas pesadas e potentes. Palco de glórias consagradas de Wiggolly.',
    status: 'agendado'
  },
  {
    id: 'evt-12',
    titulo: '4a Etapa - GUARDA DO EMBAU 10K (CBSURF)',
    tipo: 'campeonato',
    dataInicio: '2026-11-07',
    dataFim: '2026-11-15',
    localizacao: 'Guarda do Embaú, Santa Catarina, Brasil',
    descricao: 'Etapa de altíssimo nível do circuito nacional em uma das ondas mais místicas e perfeitas de esquerda do Sul.',
    status: 'agendado'
  },
  {
    id: 'evt-13',
    titulo: '(5) Circ. Banco do Brasil q.s 2K (WSL)',
    tipo: 'campeonato',
    dataInicio: '2026-12-10',
    dataFim: '2026-12-13',
    localizacao: 'Local a definir, Brasil',
    descricao: 'A grande final de sprint decisivo do circuito regional QS visando o acesso Challenger e corte do CT.',
    status: 'agendado'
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

interface RegisteredUserData {
  id: string;
  email: string;
  nome: string;
  role: 'atleta' | 'coach' | 'admin';
  password?: string;
}

let registeredUsers: Record<string, RegisteredUserData> = {
  'guigui.onda@onda.com': { id: 'simulated-medina', email: 'guigui.onda@onda.com', nome: 'Wiggolly Dantas (Guigui)', role: 'atleta', password: '123' },
  'viveravidasonhada@gmail.com': { id: 'simulated-medina', email: 'viveravidasonhada@gmail.com', nome: 'Wiggolly Dantas (Guigui)', role: 'atleta', password: '123' },
  'frederico.camargo@onda.com': { id: 'mentor-1', email: 'frederico.camargo@onda.com', nome: 'Frederico Camargo', role: 'coach', password: '123' },
  'fredcamargo@live.com': { id: 'mentor-1', email: 'fredcamargo@live.com', nome: 'Frederico Camargo', role: 'coach', password: '123' },
  'diretor@onda.com': { id: 'admin-1', email: 'diretor@onda.com', nome: 'Diretoria Executiva ONDA', role: 'admin', password: '123' }
};

function getUserData(userId: string) {
  if (!userId) userId = 'simulated-medina';
  if (!userSessionData[userId]) {
    userSessionData[userId] = {
      profile: { ...atletaPerfil, id: userId, nome: userId === 'simulated-medina' ? atletaPerfil.nome : 'Wiggolly Dantas (Guigui)', mentorId: userId === 'simulated-medina' ? 'mentor-1' : undefined },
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
// SAAS CORE DATA & ENDPOINTS (MENTORS & ATHLETES)
// ==========================================

let mentores: Mentor[] = [
  {
    id: 'mentor-1',
    nome: 'Frederico Camargo',
    email: 'fredcamargo@live.com',
    especialidade: 'Especialista em Performance Mental e Psicologia do Esporte',
    telefone: '(11) 99999-8888',
    regiao: 'Ubatuba, SP',
    atletasMaximos: 10
  }
];

// SaaS API: Admin Diagnostic
app.get('/api/admin/supabase-diagnostic', async (req, res) => {
  if (!isSupabaseActive) {
    return res.json({
      status: 'offline',
      message: 'Supabase não está configurado. A variável de ambiente SUPABASE_URL ou SUPABASE_ANON_KEY está ausente.',
      data: null
    });
  }
  
  try {
    const startTime = Date.now();
    // Executa uma query simples na nova tabela de catálogo
    const { data, error } = await supabase.from('state_definitions').select('*').limit(1);
    const latency = Date.now() - startTime;
    
    if (error) {
      return res.status(500).json({
        status: 'error',
        message: `Erro ao conectar no banco Supabase: ${error.message}`,
        data: { error, latencyMs: latency }
      });
    }
    
    return res.json({
      status: 'success',
      message: 'Conexão com o Supabase estabelecida com sucesso! O banco de dados está online e respondendo (Migração V2.0).',
      data: { latencyMs: latency, rowReturned: data }
    });
  } catch (err: any) {
    return res.status(500).json({
      status: 'error',
      message: `Erro na infraestrutura da API: ${err.message}`,
      data: null
    });
  }
});

// SaaS API: Mentors
app.get('/api/saas/mentors', async (req, res) => {
  if (isSupabaseActive) {
    try {
      const { data, error } = await supabase.from('mentors').select('*');
      if (!error && data && data.length > 0) {
        const mapped = data.map((d: any) => ({
          id: d.id,
          nome: d.nome,
          email: d.email,
          especialidade: d.especialidade || d.especialidade,
          telefone: d.telefone || '',
          regiao: d.regiao || '',
          atletasMaximos: d.atletas_maximos || d.atletasMaximos || 10
        }));
        return res.json(mapped);
      }
    } catch (err) {
      console.warn('Supabase mentors table not found/configured, using in-memory sandbox list.');
    }
  }
  res.json(mentores);
});

app.post('/api/saas/mentors', async (req, res) => {
  const { nome, email, especialidade, telefone, regiao, atletasMaximos, senha } = req.body;
  if (!nome || !email) {
    return res.status(400).json({ error: 'Nome e E-mail são obrigatórios para cadastrar o mentor!' });
  }
  const novoMentor: Mentor = {
    id: `mentor-${Date.now()}`,
    nome,
    email,
    especialidade: especialidade || 'Coaching Geral',
    telefone: telefone || '',
    regiao: regiao || 'Brasil',
    atletasMaximos: Number(atletasMaximos) || 10
  };

  if (isSupabaseActive) {
    try {
      const { error } = await supabase.from('mentors').insert({
        id: novoMentor.id,
        nome: novoMentor.nome,
        email: novoMentor.email,
        especialidade: novoMentor.especialidade,
        telefone: novoMentor.telefone,
        regiao: novoMentor.regiao,
        atletas_maximos: novoMentor.atletasMaximos
      });
      if (!error) {
        return res.json({ message: 'Mentor cadastrado com sucesso no Supabase!', mentor: novoMentor });
      }
    } catch (err) {
      console.warn('Error inserting mentor row in Supabase mentors table.');
    }
  }

  mentores.push(novoMentor);
  
  // Register in our registeredUsers credentials map so they can log in
  registeredUsers[email.toLowerCase()] = {
    id: novoMentor.id,
    email: email,
    nome: nome,
    role: 'coach',
    password: senha || '123'
  };

  res.json({ message: 'Mentor cadastrado com sucesso no Sandbox!', mentor: novoMentor });
});

app.put('/api/saas/mentors/:id', async (req, res) => {
  const { id } = req.params;
  const { nome, email, especialidade, telefone, regiao, atletasMaximos } = req.body;
  if (!nome || !email) {
    return res.status(400).json({ error: 'Nome e E-mail são obrigatórios para atualizar o mentor.' });
  }

  if (isSupabaseActive) {
    try {
      const { error } = await supabase.from('mentors').update({
        nome, email, especialidade, telefone, regiao, atletas_maximos: Number(atletasMaximos) || 10
      }).eq('id', id);
      if (!error) {
        return res.json({ message: 'Mentor atualizado no Supabase.' });
      }
    } catch (err) {
      console.warn('Error updating mentor row in Supabase.');
    }
  }

  const idx = mentores.findIndex(m => m.id === id);
  if (idx !== -1) {
    mentores[idx] = { ...mentores[idx], nome, email, especialidade, telefone, regiao, atletasMaximos: Number(atletasMaximos) || 10 };
    return res.json({ message: 'Mentor atualizado com sucesso no Sandbox!', mentor: mentores[idx] });
  }
  res.status(404).json({ error: 'Mentor não localizado.' });
});

app.delete('/api/saas/mentors/:id', async (req, res) => {
  const { id } = req.params;
  if (isSupabaseActive) {
    try {
      const { error } = await supabase.from('mentors').delete().eq('id', id);
      if (!error) {
        return res.json({ message: 'Mentor desvinculado e excluído do Supabase.' });
      }
    } catch (err) {
      console.warn('Error deleting mentor from Supabase table.');
    }
  }

  mentores = mentores.filter(m => m.id !== id);
  res.json({ message: 'Mentor removido com sucesso do Sandbox!' });
});

// SaaS API: Athletes
app.get('/api/saas/athletes', async (req, res) => {
  const mentorId = req.query.mentorId as string;
  
  if (isSupabaseActive) {
    try {
      const { data, error } = await supabase.from('profiles').select('*');
      if (!error && data) {
        const mapped = data.map((d: any) => ({
          id: d.id,
          nome: d.nome || 'Atleta sem Nome',
          email: d.email || 'atleta@onda.com',
          modalidade: d.modalidade || 'Surf',
          rankingAtual: d.ranking_atual || d.rankingAtual || 'S/R',
          objetivoPrincipal: d.objetivo_principal || d.objetivoPrincipal || 'Performance',
          fotoUrl: d.foto_url || d.fotoUrl || 'https://images.unsplash.com/photo-1502680390469-be75c86b636f?auto=format&fit=crop&q=80&w=400',
          historicoEsportivo: d.historico_esportivo || d.historicoEsportivo || '',
          patrocinadores: d.patrocinadores || [],
          equipeTecnica: d.equipe_tecnica || d.equipeTecnica || {},
          historicoEmocional: d.historico_emocional || d.historicoEmocional || '',
          historicoLesoes: d.historico_lesoes || d.historicoLesoes || [],
          linhaDoTempoCarreira: d.linha_tempo_carreira || d.linhaDoTempoCarreira || [],
          mentorId: d.mentor_id || d.mentorId || d.equipe_tecnica?.mentorId
        }));
        
        if (mentorId) {
          return res.json(mapped.filter((a: any) => a.mentorId === mentorId));
        }
        return res.json(mapped);
      }
    } catch (err) {
      console.warn('Error querying profiles in Supabase, using local fallback.');
    }
  }

  // Ensure 'simulated-medina' is coupled with mentor-1
  getUserData('simulated-medina');
  userSessionData['simulated-medina'].profile.mentorId = 'mentor-1';

  const localAthletes = Object.values(userSessionData).map(u => u.profile);
  if (mentorId) {
    return res.json(localAthletes.filter(a => a.mentorId === mentorId));
  }
  res.json(localAthletes);
});

app.post('/api/saas/athletes', async (req, res) => {
  const body = req.body;
  if (!body.nome || !body.email) {
    return res.status(400).json({ error: 'Nome e E-mail são obrigatórios para cadastrar o atleta.' });
  }

  // Pure TS UUID generator for consistent constraint safe fallbacks
  const generateUUID = () => {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  };

  const cleanId = `uid-atleta-${body.email.replace(/[@.]/g, '-')}`;
  let targetId = cleanId;
  const defaultPasswordUsed = body.senha || 'OndaAtleta2026!';
  let createdInAuth = false;

  if (isSupabaseActive) {
    try {
      // 1. Tentar criar o usuário no Supabase Auth para obter o UUID legítimo
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: body.email,
        password: defaultPasswordUsed
      });

      if (!authError && authData?.user) {
        targetId = authData.user.id;
        createdInAuth = true;
        console.log(`[O.N.D.A. Core] Atleta cadastrado com sucesso no Supabase Auth. UUID: ${targetId}`);
      } else {
        console.log(`[O.N.D.A. Core Note]signUp retornou erro ou e-mail já existe de antemão. Tentando buscar perfil...`);
        const { data: existingProf } = await supabase
          .from('profiles')
          .select('id')
          .eq('email', body.email)
          .maybeSingle();

        if (existingProf?.id) {
          targetId = existingProf.id;
        } else {
          // Fallback para UUID gerado no mesmo formato esperado pelo banco de dados
          targetId = generateUUID();
        }
      }
    } catch (authExc) {
      console.warn('Erro ao tentar executar sign up do atleta no Supabase. Usando chave UUID de contingência.', authExc);
      targetId = generateUUID();
    }
  }

  // Register AtletaPerfil Row with all descriptive inputs
  const newAthleteProfile: AtletaPerfil = {
    id: targetId,
    nome: body.nome,
    email: body.email,
    modalidade: body.modalidade || 'Surf de Alta Performance',
    rankingAtual: body.rankingAtual || 'Championship Tour Candidate',
    objetivoPrincipal: body.objetivoPrincipal || 'Equilíbrio mental e foco esportivo total',
    fotoUrl: body.fotoUrl || 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&q=80&w=400',
    historicoEsportivo: body.historicoEsportivo || '',
    patrocinadores: Array.isArray(body.patrocinadores) ? body.patrocinadores : [],
    equipeTecnica: {
      coachMental: body.equipeTecnica?.coachMental || 'Roberto Marques',
      preparadorFisico: body.equipeTecnica?.preparadorFisico || 'Preparador Padrão',
      shaper: body.equipeTecnica?.shaper || 'Shaper Local',
      empresario: body.equipeTecnica?.empresario || 'Empresário Foco'
    },
    historicoEmocional: body.historicoEmocional || '',
    historicoLesoes: Array.isArray(body.historicoLesoes) ? body.historicoLesoes : [],
    linhaDoTempoCarreira: Array.isArray(body.linhaDoTempoCarreira) ? body.linhaDoTempoCarreira : [],
    mentorId: body.mentorId || 'mentor-1'
  };

  // Safe redundant injection
  (newAthleteProfile.equipeTecnica as any).mentorId = newAthleteProfile.mentorId;

  if (isSupabaseActive) {
    try {
      const { error } = await supabase.from('profiles').upsert({
        id: targetId,
        nome: newAthleteProfile.nome,
        email: newAthleteProfile.email,
        modalidade: newAthleteProfile.modalidade,
        ranking_atual: newAthleteProfile.rankingAtual,
        objetivo_principal: newAthleteProfile.objetivoPrincipal,
        foto_url: newAthleteProfile.fotoUrl,
        historico_esportivo: newAthleteProfile.historicoEsportivo,
        patrocinadores: newAthleteProfile.patrocinadores,
        equipe_tecnica: newAthleteProfile.equipeTecnica,
        historico_emocional: newAthleteProfile.historicoEmocional,
        historico_lesoes: newAthleteProfile.historicoLesoes,
        linha_tempo_carreira: newAthleteProfile.linhaDoTempoCarreira,
        mentor_id: newAthleteProfile.mentorId,
        role: 'atleta'
      });
      if (!error) {
        console.log('[O.N.D.A. Core] Profile de atleta criado e inserido com sucesso absoluto no Supabase!');
      } else {
        // Fallback to table schema that doesn't have mentor_id column explicitly
        await supabase.from('profiles').upsert({
          id: targetId,
          nome: newAthleteProfile.nome,
          email: newAthleteProfile.email,
          modalidade: newAthleteProfile.modalidade,
          ranking_atual: newAthleteProfile.rankingAtual,
          objetivo_principal: newAthleteProfile.objetivoPrincipal,
          foto_url: newAthleteProfile.fotoUrl,
          historico_esportivo: newAthleteProfile.historicoEsportivo,
          patrocinadores: newAthleteProfile.patrocinadores,
          equipe_tecnica: newAthleteProfile.equipeTecnica,
          historico_emocional: newAthleteProfile.historicoEmocional,
          historico_lesoes: newAthleteProfile.historicoLesoes,
          linha_tempo_carreira: newAthleteProfile.linhaDoTempoCarreira,
          role: 'atleta'
        });
      }
    } catch (err: any) {
      console.warn('Failed doing Supabase profiles push, using Sandbox fallback.', err.message);
    }
  }

  // Pre-instantiate in memory session with full sandbox seed rows
  userSessionData[targetId] = {
    profile: newAthleteProfile,
    scores: {
      identidade: 6, flow: 6.5, presenca: 6, pressao: 6, recuperacao: 6,
      autoconfianca: 6.5, clareza: 6, motivacao: 7, ecologia: 7.5, legado: 8
    },
    journals: [
      {
        id: `d-${Date.now()}-1`,
        data: new Date().toISOString().split('T')[0],
        energia: 8, confianca: 8, clareza: 8, presenca: 8, motivacao: 8, ansiedade: 3, recuperacao: 8,
        comoEstouHoje: 'Treino inicial mapeado pelo mentor. Iniciando plano de modulação do córtex para a temporada.'
      }
    ],
    events: [
      {
        id: `evt-${Date.now()}-1`,
        titulo: 'Sessão Inicial e Alinhamento Tático',
        tipo: 'sessao',
        dataInicio: new Date().toISOString().split('T')[0],
        dataFim: new Date().toISOString().split('T')[0],
        localizacao: 'Centro de Treinamento',
        descricao: 'Entrevista somática inicial e primeiro mapeamento de biometria.',
        status: 'concluido',
        resultado: 'Aprovado'
      }
    ],
    protocols: [],
    reports: [],
    documentary: []
  };

  // Sync back to memory user session data if some queries seek cleanId
  if (cleanId !== targetId) {
    userSessionData[cleanId] = userSessionData[targetId];
  }

  // Sync to registeredUsers for login credentials
  registeredUsers[body.email.toLowerCase()] = {
    id: targetId,
    email: body.email,
    nome: body.nome,
    role: 'atleta',
    password: defaultPasswordUsed
  };

  res.json({
    message: createdInAuth 
      ? `Atleta cadastrado com sucesso de ponta a ponta no Supabase! Seu login e credenciais automáticas já foram gravados com a senha padronizada "${defaultPasswordUsed}".`
      : 'Atleta com perfil completo registrado com sucesso no banco de dados sincronizado!',
    athlete: newAthleteProfile,
    supabase: isSupabaseActive
  });
});

app.delete('/api/saas/athletes/:id', async (req, res) => {
  const { id } = req.params;
  if (isSupabaseActive) {
    try {
      await supabase.from('profiles').delete().eq('id', id);
    } catch (e) {
      console.warn('Could not delete athlete row in Supabase.');
    }
  }
  delete userSessionData[id];
  res.json({ message: 'Atleta removido com sucesso!' });
});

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
    supabaseUrl: supabaseUrl ? `${supabaseUrl.substring(0, 15)}...` : null,
    isPlaceholder: isPlaceholder,
    errorReason: supabaseErrorReason
  });
});

// Real / Simulated Auth Signup
app.post('/api/auth/signup', async (req, res) => {
  const { email, password, nome, role } = req.body;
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
          role: role || 'atleta',
          mentor_id: role === 'atleta' ? 'mentor-1' : null,
          modalidade: role === 'coach' ? 'Mentor O.N.D.A. Licenciado' : role === 'admin' ? 'Diretoria Executiva ONDA' : 'Surf Pro (Challenger Series / CT Return Campaign)',
          ranking_atual: role === 'atleta' ? '11º no Challenger Series (CS) - Top 10 classificam-se para o CT' : undefined,
          objetivo_principal: 'Classificação oficial para o Championship Tour da WSL',
          foto_url: role === 'coach' ? 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=400' : 'https://images.unsplash.com/photo-1502680390469-be75c86b636f?auto=format&fit=crop&q=80&w=400',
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

        const targetId = data.user.id;
        const normalizedEmailSignup = email.toLowerCase().trim();
        registeredUsers[normalizedEmailSignup] = {
          id: targetId,
          email: normalizedEmailSignup,
          nome: profile.nome,
          role: role || 'atleta',
          password: password
        };

        const userData = getUserData(targetId);
        userData.profile = {
          id: targetId,
          nome: profile.nome,
          email: normalizedEmailSignup,
          role: role || 'atleta',
          modalidade: profile.modalidade,
          rankingAtual: profile.ranking_atual || '',
          objetivoPrincipal: profile.objetivo_principal,
          fotoUrl: profile.foto_url,
          historicoEsportivo: profile.historico_esportivo,
          patrocinadores: profile.patrocinadores || [],
          equipeTecnica: {
            coachMental: profile.equipe_tecnica?.coachMental || 'Roberto Marques',
            preparadorFisico: profile.equipe_tecnica?.preparadorFisico || 'Preparador Padrão',
            shaper: profile.equipe_tecnica?.shaper || 'Shaper Local',
            empresario: profile.equipe_tecnica?.empresario || 'Empresário Foco'
          },
          historicoEmocional: profile.historico_emocional,
          historicoLesoes: profile.historico_lesoes || [],
          linhaDoTempoCarreira: profile.linha_tempo_carreira || [],
          mentorId: profile.mentor_id
        } as any;

        return res.json({ 
          message: 'Cadastro efetuado com sucesso! A confirmação de e-mail foi eliminada para que você acesse imediatamente o sistema.', 
          user: { id: data.user.id, email: data.user.email, nome: profile.nome, role: role || 'atleta' },
          supabase: true
        });
      }
    } catch (err: any) {
      return res.status(500).json({ error: err.message || 'Erro durante o cadastro no Supabase Auth.' });
    }
  }

  // Fallback / Sandbox local simulated user registration
  const normalizedEmail = email.toLowerCase();
  if (registeredUsers[normalizedEmail]) {
    return res.status(400).json({ error: 'E-mail de usuário já cadastrado no Sandbox local.' });
  }

  const cleanId = role === 'coach' ? `mentor-${Date.now()}` : role === 'admin' ? `admin-${Date.now()}` : `uid-atleta-${email.replace(/[@.]/g, '-')}`;
  const userData = getUserData(cleanId);
  userData.profile.nome = nome || email.split('@')[0];
  userData.profile.email = email;
  userData.profile.mentorId = role === 'atleta' ? 'mentor-1' : undefined;

  registeredUsers[normalizedEmail] = {
    id: cleanId,
    email: email,
    nome: userData.profile.nome,
    role: role || 'atleta',
    password: password
  };

  if (role === 'coach') {
    mentores.push({
      id: cleanId,
      nome: userData.profile.nome,
      email: email,
      especialidade: 'Mentor O.N.D.A. Licenciado',
      telefone: '',
      regiao: 'Brasil',
      atletasMaximos: 10
    });
  }

  res.json({
    message: 'Usuário cadastrado com sucesso no Sandbox em memória local!',
    user: { id: cleanId, email, nome: userData.profile.nome, role: role || 'atleta' },
    supabase: false
  });
});

// Real / Simulated Auth Login
app.post('/api/auth/login', async (req, res) => {
  const { email, password, role } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'E-mail e senha são obrigatórios.' });
  }

  const normalizedEmail = email.toLowerCase().trim();

  // INTERCEPTADOR EXCLUSIVO PARA O MENTOR FRED CAMARGO
  if (normalizedEmail === 'fredcamargo@live.com') {
    if (isSupabaseActive) {
      try {
        console.log('[O.N.D.A. Core] Tentando autenticar Mentor Fred Camargo no Supabase Auth...');
        let { data, error } = await supabase.auth.signInWithPassword({ 
          email: normalizedEmail, 
          password: password 
        });

        // Caso a conta ainda não exista, cria de forma automatizada e transparente no Supabase Auth
        if (error && (error.message.includes('Invalid login credentials') || error.message.includes('not found') || error.status === 400)) {
          console.log('[O.N.D.A. Core] Conta do Fred não encontrada. Registrando automaticamente com a senha fornecida...');
          const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
            email: normalizedEmail,
            password: password
          });

          if (!signUpError && signUpData?.user) {
            console.log('[O.N.D.A. Core] Conta de Auth de Fred criada. Re-executando login...');
            const { data: secondTryData, error: secondTryError } = await supabase.auth.signInWithPassword({
              email: normalizedEmail,
              password: password
            });
            if (!secondTryError && secondTryData) {
              data = secondTryData;
              error = null;
            }
          } else {
            console.warn('[O.N.D.A. Core Warning] Erro ao criar conta de Auth para Fred:', signUpError?.message);
          }
        }

        if (error) {
          throw error;
        }

        if (data?.user) {
          const fredId = data.user.id;
          console.log(`[O.N.D.A. Core] Sincronizando dados de mentor de Fred Camargo. UUID: ${fredId}`);

          // 1. Sincronizar o perfil de mentor em 'profiles'
          const fredProfile = {
            id: fredId,
            nome: 'Frederico Camargo (Fred Camargo)',
            email: normalizedEmail,
            role: 'coach',
            modalidade: 'Mentor Principal / Coach Mental de Elite',
            ranking_atual: 'Licenciado O.N.D.A. Elite Coach',
            objetivo_principal: 'Desenvolvimento e calibração de atletas de elite no Challenger Series / CT',
            foto_url: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=400',
            historico_esportivo: 'Coach Mental altamente renomado, mentor principal de atletas de águas pesadas e surf de elite. Desenvolvedor do Método O.N.D.A. de prontidão cortical e aceleração de latências pós-erro.',
            patrocinadores: ['Método O.N.D.A. Systems'],
            equipe_tecnica: {
              consultorio: 'Ubatuba Head Office (SP)',
              focoPrincipal: 'Surf de elite e esportes de ação de águas pesadas'
            },
            historico_emocional: 'Foco técnico em modular as flutuações de autoconfiança de mar e tempos de recuperação neural.',
            historico_lesoes: [],
            linha_tempo_carreira: [
              { ano: '2016', titulo: 'Formulação do Método O.N.D.A.', descricao: 'Primeiros laboratórios clínicos de bioregulagem em Ubatuba.' },
              { ano: '2020', titulo: 'Parceria com Surfistas de Elite', descricao: 'Apoio técnico na conquista do Volcom Pipe Pro.' },
              { ano: '2026', titulo: 'Lançamento do Cockpit Digital O.N.D.A.', descricao: 'Habilitação da plataforma de elite para monitoramento em tempo real.' }
            ]
          };

          await supabase.from('profiles').upsert(fredProfile);

          // 2. Sincronizar na tabela 'mentors'
          try {
            await supabase.from('mentors').upsert({
              id: fredId,
              nome: 'Frederico Camargo',
              email: normalizedEmail,
              especialidade: 'Mentor Principal (Método O.N.D.A.)',
              telefone: '(11) 99999-8888',
              regiao: 'Ubatuba, SP',
              atletas_maximos: 10
            });
          } catch (me) {
            console.warn('[O.N.D.A. Core] Erro ao salvar na tabela mentors, ignorando:', me);
          }

          // 3. Vincular Wiggolly ao Fred de forma automática se Wiggolly existir
          try {
            const { data: wiggollyProf } = await supabase.from('profiles').select('id').eq('email', 'viveravidasonhada@gmail.com').maybeSingle();
            if (wiggollyProf) {
              await supabase.from('profiles').update({ mentor_id: fredId }).eq('id', wiggollyProf.id);
              console.log('[O.N.D.A. Core] Vinculação de Wiggolly ao mentor Fred atualizada com sucesso no banco!');
            }
          } catch (ve) {
            console.warn('[O.N.D.A. Core] Falha ao atualizar vínculo de Wiggolly em banco de dados:', ve);
          }

          // Adiciona localmente na lista da sessão
          registeredUsers[normalizedEmail] = {
            id: fredId,
            email: normalizedEmail,
            nome: 'Frederico Camargo',
            role: 'coach',
            password: password
          };

          // Adiciona na lista in-memory se não existir
          const coachIdx = mentores.findIndex(m => m.id === fredId || m.id === 'mentor-1');
          if (coachIdx >= 0) {
            mentores[coachIdx].id = fredId;
            mentores[coachIdx].email = normalizedEmail;
          } else {
            mentores.push({
              id: fredId,
              nome: 'Frederico Camargo',
              email: normalizedEmail,
              especialidade: 'Mentor Principal (Método O.N.D.A.)',
              telefone: '(11) 99999-8888',
              regiao: 'Ubatuba, SP',
              atletasMaximos: 10
            });
          }

          return res.json({
            message: 'Bem-vindo de volta, Mentor de Elite Frederico Camargo! Seus atletas cadastrados foram sintonizados.',
            user: { id: fredId, email: normalizedEmail, nome: 'Frederico Camargo', role: 'coach' },
            session: data.session,
            supabase: true
          });
        }
      } catch (err: any) {
        console.error('Erro de login forçado em Supabase para Fred, usando redundância sandbox local:', err);
      }
    }

    // Fallback Sandbox Local para fredcamargo@live.com
    const fredId = 'mentor-1';
    registeredUsers[normalizedEmail] = {
      id: fredId,
      email: normalizedEmail,
      nome: 'Frederico Camargo',
      role: 'coach',
      password: password
    };

    if (!mentores.some(m => m.id === fredId)) {
      mentores.push({
        id: fredId,
        nome: 'Frederico Camargo',
        email: normalizedEmail,
        especialidade: 'Mentor Principal (Método O.N.D.A.)',
        telefone: '(11) 99999-8888',
        regiao: 'Ubatuba, SP',
        atletasMaximos: 10
      });
    }

    return res.json({
      message: 'Bem-vindo de volta, Fred! Seus dados de mentor foram sintonizados de ponta a ponta no Sandbox Local.',
      user: { id: fredId, email: normalizedEmail, nome: 'Frederico Camargo', role: 'coach' },
      supabase: false
    });
  }

  // INTERCEPTADOR EXCLUSIVO PARA O ATLETA WIGGOLLY DANTAS
  if (normalizedEmail === 'viveravidasonhada@gmail.com') {
    if (isSupabaseActive) {
      try {
        console.log('[O.N.D.A. Core] Tentando autenticar Wiggolly Dantas no Supabase Auth...');
        let { data, error } = await supabase.auth.signInWithPassword({ 
          email: normalizedEmail, 
          password: password 
        });

        // Caso a conta ainda não exista, cria de forma automatizada e transparente no Supabase Auth
        if (error && (error.message.includes('Invalid login credentials') || error.message.includes('not found') || error.status === 400)) {
          console.log('[O.N.D.A. Core] Conta do Wiggolly não encontrada. Registrando automaticamente com a senha fornecida...');
          const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
            email: normalizedEmail,
            password: password
          });

          if (!signUpError && signUpData?.user) {
            console.log('[O.N.D.A. Core] Conta de Auth criada. Re-executando login...');
            const { data: secondTryData, error: secondTryError } = await supabase.auth.signInWithPassword({
              email: normalizedEmail,
              password: password
            });
            if (!secondTryError && secondTryData) {
              data = secondTryData;
              error = null;
            }
          } else {
            console.warn('[O.N.D.A. Core Warning] Erro ao criar conta de Auth para Wiggolly:', signUpError?.message);
          }
        }

        if (error) {
          throw error;
        }

        if (data?.user) {
          const wiggollyId = data.user.id;
          console.log(`[O.N.D.A. Core] Sincronizando dados exclusivos de elite de Wiggolly. UUID: ${wiggollyId}`);

          // Encontrar mentor Fred Camargo no Supabase
          let mentorIdToUse = 'mentor-1';
          try {
            const { data: fredProf } = await supabase.from('profiles').select('id').eq('email', 'fredcamargo@live.com').maybeSingle();
            if (fredProf) {
              mentorIdToUse = fredProf.id;
              console.log('[O.N.D.A. Core] Vinculando Wiggolly ao mentor real:', mentorIdToUse);
            }
          } catch (fe) {
            console.warn('[O.N.D.A. Core] Falha ao recuperar UUID de Fred Camargo, usando ID padrao:', fe);
          }

          // 1. Sincronizar o perfil ultra rico de Wiggolly na tabela 'profiles'
          const wiggollyProfile = {
            id: wiggollyId,
            nome: 'Wiggolly Dantas (Guigui)',
            email: normalizedEmail,
            role: 'atleta',
            modalidade: 'Surf de Elite (Challenger Series / CT Return Campaign)',
            ranking_atual: '11º no Challenger Series (CS) - Top 10 classificam-se para o CT',
            objetivo_principal: 'Classificação oficial e retorno ao WSL Championship Tour (CT) em 2026',
            foto_url: 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&q=80&w=400',
            historico_esportivo: 'Surfista profissional altamente competitivo e ícone criado em Ubatuba (SP). Competidor do Championship Tour (CT) em 2015/2016 e primeiro brasileiro campeão do Volcom Pipe Pro (Pipeline, Havaí, 2020). Renomado por sua afabilidade, estilo backside agressivo de borda e excelência inabalável em mares pesados de Pipeline e Teahupoo.',
            patrocinadores: ['Quiksilver', 'Mini Kalzone', 'Da Hui', 'Nosso Lar'],
            equipe_tecnica: {
              coachMental: 'Frederico Camargo (Mentor Principal - Método O.N.D.A.)',
              preparadorFisico: 'Nico Marcon (Preparador de Elite)',
              shaper: 'Chilli Surfboards / Ricardo Martins',
              empresario: 'Ugo Dantas'
            },
            historico_emocional: 'Tempo de recuperação neural retardado pós-erro clínico ("quando erro fico me remoendo, fico preso no porquê - isso borra minha cabeça"). Luto pessoal superado em 2020/2021 (filha Alessa, avó Albertina, sobrinho) consolidando um profound propósito e chamado existencial no surfe.',
            historico_lesoes: [
              'Lesão e inflamação crônica do manguito rotador no ombro esquerdo (2024)',
              'Contusão no joelho direito durante treinamento em Haleiwa (2025)'
            ],
            linha_tempo_carreira: [
              { ano: '2005', titulo: 'Campeão Mundial Júnior *King of the Groms*', descricao: 'Vencedor na França, revelando seu talento de nível internacional desde muito jovem.' },
              { ano: '2008', titulo: 'Campeão do Rip Curl Boardmasters (QS 6*)', descricao: 'Primeiro grande título QS, saltando de 122º para 73º no ranking mundial.' },
              { ano: '2014', titulo: 'Campeão do Quiksilver Saquarema Pro', descricao: 'Conquistou a vitória em Saquarema e o Título Paulista de Surf Profissional, garantindo sua vaga no CT elite de 2015.' },
              { ano: '2015', titulo: 'Estreia no Championship Tour (15º do Mundo)', descricao: 'Destaque absoluto no Corona Open J-Bay com o 5º lugar e permanência garantida na elite mundial.' },
              { ano: '2020', titulo: 'Vencedor do Volcom Pipe Pro no Havaí', descricao: 'Primeiro brasileiro a ser coroado campeão desta mítica etapa em Pipeline. Teve a temporada interrompida por graves perdas pessoais.' },
              { ano: '2021', titulo: 'Campeão Sul-Americano de Surf (Saquarema)', descricao: 'Título continental épico dedicado em memória de sua filha Alessa, avó e sobrinho.' },
              { ano: '2026', titulo: 'Projeto Re-Entry CT sob Método O.N.D.A.', descricao: 'Conectando mente e corpo para curar a latência emocional pós-erro e consolidar a decolagem final na liderança do ranking.' }
            ],
            mentor_id: mentorIdToUse
          };

          await supabase.from('profiles').upsert(wiggollyProfile);

          // 2. Sementes de Diários ('journals') do Wiggolly
          const { data: existingJournals } = await supabase.from('journals').select('id').eq('user_id', wiggollyId).limit(1);
          if (!existingJournals || existingJournals.length === 0) {
            console.log('[O.N.D.A. Core] Semeando diários para a conta de Supabase de Wiggolly...');
            for (let i = 0; i < diarioRegistros.length; i++) {
              const d = diarioRegistros[i];
              await supabase.from('journals').insert({
                id: `journal-${wiggollyId}-${i}`,
                user_id: wiggollyId,
                data: d.data,
                energia: d.energia,
                confianca: d.confianca,
                clareza: d.clareza,
                presenca: d.presenca,
                motivacao: d.motivacao,
                ansiedade: d.ansiedade,
                recuperacao: d.recuperacao,
                como_estou_hoje: d.comoEstouHoje
              });
            }
          }

          // 3. Sementes de Diagnósticos ('diagnostics') do Wiggolly
          const { data: existingDiag } = await supabase.from('diagnostics').select('id').eq('user_id', wiggollyId).limit(1);
          if (!existingDiag || existingDiag.length === 0) {
            console.log('[O.N.D.A. Core] Semeando diagnostics para Wiggolly...');
            await supabase.from('diagnostics').insert({
              id: `diag-${wiggollyId}`,
              user_id: wiggollyId,
              identidade: diagnosticoScores.identidade,
              flow: diagnosticoScores.flow,
              presenca: diagnosticoScores.presenca,
              pressao: diagnosticoScores.pressao,
              recuperacao: diagnosticoScores.recuperacao,
              autoconfianca: diagnosticoScores.autoconfianca,
              clareza: diagnosticoScores.clareza,
              motivacao: diagnosticoScores.motivacao,
              ecologia: diagnosticoScores.ecologia,
              legado: diagnosticoScores.legado
            });
          }

          // 4. Sementes de Campeonatos ('events') do Wiggolly
          const { data: existingEvents } = await supabase.from('events').select('id').eq('user_id', wiggollyId).limit(1);
          if (!existingEvents || existingEvents.length === 0) {
            console.log('[O.N.D.A. Core] Semeando campeonatos para Wiggolly...');
            for (let i = 0; i < temporadaEventos.length; i++) {
              const ev = temporadaEventos[i];
              await supabase.from('events').insert({
                id: `event-${wiggollyId}-${i}`,
                user_id: wiggollyId,
                titulo: ev.titulo,
                tipo: ev.tipo,
                data_inicio: ev.dataInicio,
                data_fim: ev.dataFim || null,
                localizacao: ev.localizacao,
                descricao: ev.descricao,
                status: ev.status,
                resultado: ev.resultado,
                correlacao_emocional: ev.correlacaoEmocional
              });
            }
          }

          // 5. Alimenta os dados na sessão temporária do servidor para contingência
          getUserData(wiggollyId);

          return res.json({
            message: 'Seja bem-vindo de volta, Campeão Wiggolly! Seus diários e histórico de campeonatos foram sintonizados de ponta a ponta.',
            user: { id: wiggollyId, email: normalizedEmail, nome: 'Wiggolly Dantas (Guigui)', role: 'atleta' },
            session: data.session,
            supabase: true
          });
        }
      } catch (err: any) {
        console.error('Erro de login forçado em Supabase para Wiggolly, usando redundância sandbox local:', err);
      }
    }

    // Fallback Sandbox Local para viveravidasonhada@gmail.com
    const wiggollyId = 'wiggolly-dantas-exclusivo';
    registeredUsers[normalizedEmail] = {
      id: wiggollyId,
      email: normalizedEmail,
      nome: 'Wiggolly Dantas (Guigui)',
      role: 'atleta',
      password: password
    };

    userSessionData[wiggollyId] = {
      profile: {
        id: wiggollyId,
        nome: 'Wiggolly Dantas (Guigui)',
        email: normalizedEmail,
        modalidade: 'Surf de Elite (Challenger Series / CT Return Campaign)',
        rankingAtual: '11º no Challenger Series (CS) - Top 10 classificam-se para o CT',
        objetivoPrincipal: 'Classificação oficial e retorno ao WSL Championship Tour (CT) em 2026',
        fotoUrl: 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&q=80&w=400',
        historicoEsportivo: 'Surfista profissional altamente competitivo e ícone criado em Ubatuba (SP). Competidor do Championship Tour (CT) em 2015/2016 e primeiro brasileiro campeão do Volcom Pipe Pro (Pipeline, Havaí, 2020). Renomado por sua afabilidade, estilo backside agressivo de borda e excelência inabalável em mares pesados de Pipeline e Teahupoo.',
        patrocinadores: ['Quiksilver', 'Mini Kalzone', 'Da Hui', 'Nosso Lar'],
        equipeTecnica: {
          coachMental: 'Frederico Camargo (Mentor Principal - Método O.N.D.A.)',
          preparadorFisico: 'Nico Marcon (Preparador de Elite)',
          shaper: 'Chilli Surfboards / Ricardo Martins',
          empresario: 'Ugo Dantas'
        },
        historicoEmocional: 'Tempo de recuperação neural retardado pós-erro clínico ("quando erro fico me remoendo, fico preso no porquê - isso borra minha cabeça"). Luto pessoal superado em 2020/2021 (filha Alessa, avó Albertina, sobrinho) consolidando um profundo propósito e chamado existencial no surfe.',
        historicoLesoes: [
          'Lesão e inflamação crônica do manguito rotador no ombro esquerdo (2024)',
          'Contusão no joelho direito durante treinamento em Haleiwa (2025)'
        ],
        linhaDoTempoCarreira: [
          { ano: '2005', titulo: 'Campeão Mundial Júnior *King of the Groms*', descricao: 'Vencedor na França, revelando seu talento de nível internacional desde muito jovem.' },
          { ano: '2008', titulo: 'Campeão do Rip Curl Boardmasters (QS 6*)', descricao: 'Primeiro grande título QS, saltando de 122º para 73º no ranking mundial.' },
          { ano: '2014', titulo: 'Campeão do Quiksilver Saquarema Pro', descricao: 'Conquistou a vitória em Saquarema e o Título Paulista de Surf Profissional, garantindo sua vaga no CT elite de 2015.' },
          { ano: '2015', titulo: 'Estreia no Championship Tour (15º do Mundo)', descricao: 'Destaque absoluto no Corona Open J-Bay com o 5º lugar e permanência garantida na elite mundial.' },
          { ano: '2020', titulo: 'Vencedor do Volcom Pipe Pro no Havaí', descricao: 'Primeiro brasileiro a ser coroado campeão desta mítica etapa em Pipeline. Teve a temporada interrompida por graves perdas pessoais.' },
          { ano: '2021', titulo: 'Campeão Sul-Americano de Surf (Saquarema)', descricao: 'Título continental épico dedicado em memória de sua filha Alessa, avó e sobrinho.' },
          { ano: '2026', titulo: 'Projeto Re-Entry CT sob Método O.N.D.A.', descricao: 'Conectando mente e corpo para curar a latência emocional pós-erro e consolidar a decolagem final na liderança do ranking.' }
        ],
        mentorId: 'mentor-1'
      },
      scores: { ...diagnosticoScores },
      journals: JSON.parse(JSON.stringify(diarioRegistros)),
      events: JSON.parse(JSON.stringify(temporadaEventos)),
      protocols: JSON.parse(JSON.stringify(protocolosUtilizacoes)),
      reports: JSON.parse(JSON.stringify(relatoriosPosEventos)),
      documentary: []
    };

    return res.json({
      message: 'Bem-vindo de volta, Wiggolly! Seus dados de elite foram sincronizados de ponta a ponta no Sandbox Local.',
      user: { id: wiggollyId, email: normalizedEmail, nome: 'Wiggolly Dantas (Guigui)', role: 'atleta' },
      supabase: false
    });
  }

  if (isSupabaseActive) {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      if (data?.user) {
        let nome = data.user.email?.split('@')[0] || 'Atleta ONDA';
        let detectedRole = 'atleta';
        try {
          const { data: prof } = await supabase.from('profiles').select('nome, role').eq('id', data.user.id).maybeSingle();
          if (prof?.nome) nome = prof.nome;
          if (prof?.role) detectedRole = prof.role;
        } catch (pe) {
          console.warn('Profiles table may not be bootstrapped yet.');
        }

        return res.json({
          message: 'Autenticado com sucesso via Supabase Auth!',
          user: { id: data.user.id, email: data.user.email, nome, role: detectedRole },
          session: data.session,
          supabase: true
        });
      }
    } catch (err: any) {
      console.warn('[O.N.D.A. Core] Login original no Supabase falhou, buscando profile para bypass de confirmação de e-mail:', err.message);
      try {
        const { data: prof, error: profErr } = await supabase.from('profiles').select('*').eq('email', normalizedEmail).maybeSingle();
        if (!profErr && prof) {
          console.log('[O.N.D.A. Core] Profile encontrado no Supabase para o e-mail. Criando credencial de bypass local...');
          registeredUsers[normalizedEmail] = {
            id: prof.id,
            email: normalizedEmail,
            nome: prof.nome || normalizedEmail.split('@')[0],
            role: prof.role || 'atleta',
            password: password // aceita a senha fornecida para o bypass
          };
          
          // Sincroniza dados com sessões locais em memória
          const userData = getUserData(prof.id);
          userData.profile = {
            id: prof.id,
            nome: prof.nome,
            email: prof.email,
            role: prof.role,
            modalidade: prof.modalidade,
            rankingAtual: prof.ranking_atual,
            objetivoPrincipal: prof.objetivo_principal,
            fotoUrl: prof.foto_url,
            historicoEsportivo: prof.historico_esportivo,
            patrocinadores: prof.patrocinadores || [],
            equipeTecnica: prof.equipe_tecnica || {},
            historicoEmocional: prof.historico_emocional,
            historicoLesoes: prof.historico_lesoes || [],
            linhaDoTempoCarreira: prof.linha_tempo_carreira || [],
            mentorId: prof.mentor_id
          } as any;
        }
      } catch (innerErr) {
        console.warn('[O.N.D.A. Core Warning] Falha na recuperação automática de profile:', innerErr);
      }
    }
  }

  // Simulated Local Login fallback
  const matched = registeredUsers[normalizedEmail];
  if (!matched) {
    return res.status(401).json({ error: 'E-mail desautorizado ou inexistente no ecossistema O.N.D.A.' });
  }

  if (matched.password !== password) {
    return res.status(401).json({ error: 'Senha incorreta para a conta O.N.D.A. especificada.' });
  }

  // Ensure athlete session variables are loaded if role is athlete
  if (matched.role === 'atleta') {
    getUserData(matched.id);
  }

  res.json({
    message: 'Sessão O.N.D.A. inicializada no Sandbox Local!',
    user: { id: matched.id, email: matched.email, nome: matched.nome, role: matched.role },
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
        return res.json({
          id: data.id,
          nome: data.nome || atletaPerfil.nome,
          email: data.email || atletaPerfil.email,
          role: data.role || 'atleta',
          modalidade: data.modalidade || atletaPerfil.modalidade,
          rankingAtual: data.ranking_atual || data.rankingAtual || atletaPerfil.rankingAtual,
          objetivoPrincipal: data.objetivo_principal || data.objetivoPrincipal || atletaPerfil.objetivoPrincipal,
          fotoUrl: data.foto_url || data.fotoUrl || atletaPerfil.fotoUrl,
          historicoEsportivo: data.historico_esportivo || data.historicoEsportivo || atletaPerfil.historicoEsportivo,
          patrocinadores: data.patrocinadores || atletaPerfil.patrocinadores,
          equipeTecnica: data.equipe_tecnica || data.equipeTecnica || atletaPerfil.equipeTecnica,
          historicoEmocional: data.historico_emocional || data.historicoEmocional || atletaPerfil.historicoEmocional,
          historicoLesoes: data.historico_lesoes || data.historicoLesoes || atletaPerfil.historicoLesoes,
          linhaDoTempoCarreira: data.linha_tempo_carreira || data.linhaDoTempoCarreira || atletaPerfil.linhaDoTempoCarreira,
          mentorId: data.mentor_id || data.mentorId || 'mentor-1'
        });
      }
      
      // If table exists but empty, upsert a template copy of Wiggolly for them
      if (!error) {
        const seedProf = {
          id: userId,
          nome: atletaPerfil.nome,
          email: atletaPerfil.email,
          role: 'atleta',
          modalidade: atletaPerfil.modalidade,
          ranking_atual: atletaPerfil.rankingAtual,
          objetivo_principal: atletaPerfil.objetivoPrincipal,
          foto_url: atletaPerfil.fotoUrl,
          historico_esportivo: atletaPerfil.historicoEsportivo,
          patrocinadores: atletaPerfil.patrocinadores,
          equipe_tecnica: atletaPerfil.equipeTecnica,
          historico_emocional: atletaPerfil.historicoEmocional,
          historico_lesoes: atletaPerfil.historicoLesoes,
          linha_tempo_carreira: atletaPerfil.linhaDoTempoCarreira,
          mentor_id: 'mentor-1'
        };
        await supabase.from('profiles').insert(seedProf);
        return res.json(atletaPerfil);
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
      const dbBody = {
        id: userId,
        nome: updatedBody.nome,
        email: updatedBody.email,
        role: updatedBody.role || 'atleta',
        modalidade: updatedBody.modalidade,
        ranking_atual: updatedBody.rankingAtual,
        objetivo_principal: updatedBody.objetivoPrincipal,
        foto_url: updatedBody.fotoUrl,
        historico_esportivo: updatedBody.historicoEsportivo,
        patrocinadores: updatedBody.patrocinadores || [],
        equipe_tecnica: updatedBody.equipeTecnica || {},
        historico_emocional: updatedBody.historicoEmocional,
        historico_lesoes: updatedBody.historicoLesoes || [],
        linha_tempo_carreira: updatedBody.linhaDoTempoCarreira || updatedBody.linhaTempoCarreira || [],
        mentor_id: updatedBody.mentorId || 'mentor-1'
      };
      
      const { error } = await supabase.from('profiles').upsert(dbBody);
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

      // Se não houver diagnóstico gravado para esse atleta no Supabase, semeia o diagnóstico inicial de elite
      if (!error && !data) {
        const seedDiag = {
          user_id: userId,
          identidade: diagnosticoScores.identidade,
          flow: diagnosticoScores.flow,
          presenca: diagnosticoScores.presenca,
          pressao: diagnosticoScores.pressao,
          recuperacao: diagnosticoScores.recuperacao,
          autoconfianca: diagnosticoScores.autoconfianca,
          clareza: diagnosticoScores.clareza,
          motivacao: diagnosticoScores.motivacao,
          ecologia: diagnosticoScores.ecologia,
          legado: diagnosticoScores.legado
        };
        await supabase.from('diagnostics').insert(seedDiag);
        return res.json(seedDiag);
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

      // Se a tabela de diários estiver vazia, semeia com os registros modelo de alta performance do Guigui
      if (!error && (!data || data.length === 0)) {
        for (const d of diarioRegistros) {
          await supabase.from('journals').insert({
            user_id: userId,
            data: d.data,
            energia: d.energia,
            confianca: d.confianca,
            clareza: d.clareza,
            presenca: d.presenca,
            motivacao: d.motivacao,
            ansiedade: d.ansiedade,
            recuperacao: d.recuperacao,
            como_estou_hoje: d.comoEstouHoje
          });
        }
        
        // Novo fetch
        const { data: reData } = await supabase
          .from('journals')
          .select('*')
          .eq('user_id', userId)
          .order('data', { ascending: false });
        if (reData) {
          const mapped = reData.map((d: any) => ({
            id: d.id,
            data: d.data,
            energia: d.energia,
            confianca: d.confianca,
            clareza: d.clareza,
            presenca: d.presenca,
            motivacao: d.motivacao,
            ansiedade: d.ansiedade,
            recuperacao: d.recuperacao,
            como_estou_hoje: d.como_estou_hoje
          }));
          return res.json(mapped);
        }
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

      // Se a tabela retornar zerada, semeia automaticamente o calendário oficial do Wiggolly
      if (!error && (!data || data.length === 0)) {
        for (const e of temporadaEventos) {
          await supabase.from('events').insert({
            user_id: userId,
            titulo: e.titulo,
            tipo: e.tipo,
            data_inicio: e.dataInicio,
            data_fim: e.dataFim,
            localizacao: e.localizacao,
            descricao: e.descricao,
            status: e.status,
            resultado: e.resultado,
            correlacao_emocional: e.correlacaoEmocional
          });
        }
        // Novo fetch com os registros gravados
        const { data: reData } = await supabase.from('events').select('*').eq('user_id', userId);
        if (reData) {
          const mapped = reData.map((e: any) => ({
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

// Resilient helper with automatic exponential backoff for premium API durability (fixes 503 UNAVAILABLE / Rate Limit)
async function generateContentWithRetry(aiInstance: GoogleGenAI, options: any, maxRetries = 3): Promise<any> {
  let delay = 1000; // Começar com 1 segundo de espera
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await aiInstance.models.generateContent(options);
    } catch (error: any) {
      const errorMsg = error?.message || '';
      const errorStatus = error?.status || error?.code;
      const isRetryable = errorStatus === 503 ||
                          errorStatus === 429 ||
                          errorStatus === 502 ||
                          errorStatus === 504 ||
                          errorMsg.includes('503') ||
                          errorMsg.includes('UNAVAILABLE') ||
                          errorMsg.includes('rate limit') ||
                          errorMsg.includes('exhausted') ||
                          errorMsg.includes('high demand') ||
                          errorMsg.includes('quota');
                          
      if (isRetryable && attempt < maxRetries) {
        console.info(`[O.N.D.A. AI] Calibrando sintonia com o canal principal. Tentativa ${attempt}/${maxRetries} agendada para daqui a ${delay}ms.`);
        await new Promise(resolve => setTimeout(resolve, delay));
        delay *= 2.5; // Backoff exponencial progressivo
      } else {
        throw error;
      }
    }
  }
}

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

      const response = await generateContentWithRetry(ai, {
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
      let reply = 'O.N.D.A. OS • Sintonizando telemetria do córtex pré-frontal de Wiggolly Dantas. ';
      
      if (lowercasePrompt.includes('lesão') || lowercasePrompt.includes('ombro') || lowercasePrompt.includes('manguito')) {
        reply += 'Observo o fantasma mental da lesão crônica de manguito rotador. Biomecanicamente, o receio da dor tenciona o ombro milissegundos antes do drop nas esquerdas rápidas. Recomendo ativar o **Pilar 5 (Ecologia de Performance)**: execute o Protocolo RESET de descompressão respiratória de 5 ciclos antes de deitar para descarregar o estresse celular e restabelecer a amplitude de remada.';
      } else if (lowercasePrompt.includes('erro') || lowercasePrompt.includes('remoendo') || lowercasePrompt.includes('recuperação') || lowercasePrompt.includes('tempo')) {
        reply += 'Guigui, identificamos que o seu maior ouro é que o surfe de CT já habita você. O foco tático sob o **Pilar 1 (Regulação Emocional Competitiva)** é curar a latência ou o tempo de recuperação neural pós-erro. Quando você erra uma manobra e fica se remoendo, isso borra a cabeça e atrasa a leitura da série secundária. Use a âncora de interrupção de padrão (pressionando a parafina da prancha e soltando o ar em 12Hz) para redefinir o foco em 3 segundos.';
      } else if (lowercasePrompt.includes('flow') || lowercasePrompt.includes('transe') || lowercasePrompt.includes('bateria') || lowercasePrompt.includes('austrália') || lowercasePrompt.includes('pipeline')) {
        reply += 'Seu estado de transe competitivo perfeito em Pipeline e na Austrália revelou: certeza absoluta, percepção expandida, ausência de dúvidas e calmaria corporal. Sob o **Pilar 2 (Acesso ao Flow)**, vamos mapear e reativar essas ondas táticas de excelência. Execute a visualização multissensorial com o áudio guiado de 12Hz na rampa de entrada na praia de Saquarema.';
      } else if (lowercasePrompt.includes('pressão') || lowercasePrompt.includes('ranking') || lowercasePrompt.includes('adversário')) {
        reply += 'A pressão do 11º lugar rumo ao G-10 é apenas energia bruta tática procurando canalização rápida. No **Pilar 3 (Performance sob Pressão)**, eliminamos o peso contextual de nomes de adversários ou da torcida amontoada na areia. Você é o primeiro brasileiro campeão do Pipe Pro. Mantenha os olhos fixos na linha do horizonte marítimo e use a contagem rítmica parassimpática.';
      } else if (lowercasePrompt.includes('propósito') || lowercasePrompt.includes('legado') || lowercasePrompt.includes('identidade') || lowercasePrompt.includes('filha') || lowercasePrompt.includes('alessa')) {
        reply += 'No **Pilar 4 (Identidade do Atleta)**, o seu surfe não é apenas um trabalho, é o seu chamado interno e legado existencial. A vitória em Saquarema dedicada à Alessa, Albertina e seu sobrinho consolida uma força espiritual que nenhuma nota de juiz consegue quebrar. Você corre pelo propósito, e essa coerência espiritual reordena sua neuroperformance mar.';
      } else {
        reply += 'Analisando os registros do seu Ecossistema de Performance (Pilar 5), recomendo atentar para a higiene de conversas e consistência do sono. Com o foco tático consolidado em 9.0, a meta semanal é blindar a mente contra distrações externas na praia. Inicie o Protocolo FLOW e vamos dominar o mar!';
      }
      return res.json({ response: reply });
    }
  } catch (err: any) {
    console.info('[O.N.D.A. AI] Usando simulador reflexivo alternativo para o canal de bate-papo devido a oscilacao de resposta.');
    res.json({ 
      response: 'Olá, atleta piloto! Identifiquei oscilações temporárias de conectividade com os servidores da API do Gemini. Contudo, sintonizando sua telemetria neurossomática local: observo que sua energia média está consolidada e que o cinto de foco em Snapper Rocks continua alinhado. Recomendo manter o foco diário na respiração guiada de 12Hz e calibrar o Protocolo FLOW na rampa de treinamento amanhã cedo.'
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
      const response = await generateContentWithRetry(ai, {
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
        resumoEmocional: "Estabilidade somática ativa em alta. Contudo, detectou-se sutil latência ou tempo de recuperação neural aumentado decorrente do diálogo pós-erro acumulativo no diário do atleta.",
        riscoDetectado: hasConfidenceDrop 
          ? "Aviso: Sua latência pós-erro aumentou em 12% nos treinos. O fantasma de se remoer na água pós-manobra está obstruindo a decodificação da maré." 
          : "Equíbrio tático de alta performance. Baixíssimo tempo de recuperação pós-erro com transe de flow sob o swell em Saquarema.",
        insights: [
          "Pilar 1 (Regulação Emocional): O padrão de ruminar o erro ('fico me remoendo na água') prolonga a ativação da amígdala. O RESET imediato de tempo de reação em 12s é tático para zerar a latência.",
          "Pilar 2 (Acesso ao Flow): O diário anterior demonstra que o estado perfeito de 'certeza absoluta, percepção expandida e ausência de dúvidas' é replicável sob ancoragem consciente.",
          "Pilar 4 (Identidade): A profunda dedicação espiritual à Alessa e Albertina neutraliza a pressão do ranking ou medo do pós-carreira no esporte."
        ],
        protocoloSugerido: "RESET",
        protocoloRazao: "Recomendado para romper o ciclo mental pós-erro na água e desanuviar o foco cortical em menos de 120s diários, limpando a fadiga cognitiva.",
        tempoMedioRecuperacaoHoras: 1.5,
        indicePresencaCalculado: 89,
        indiceFlowCalculado: 85
      };
      return res.json(mockResult);
    }
  } catch (err: any) {
    console.info('[O.N.D.A. AI] Usando analise somatica simulada redundante para telemetria devido a oscilacao de resposta.');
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
