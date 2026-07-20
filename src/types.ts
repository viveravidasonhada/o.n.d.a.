/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface AtletaPerfil {
  id: string;
  nome: string;
  email: string;
  modalidade: string;
  rankingAtual: string;
  objetivoPrincipal: string;
  fotoUrl: string;
  historicoEsportivo: string;
  patrocinadores: string[];
  equipeTecnica: {
    coachMental: string;
    preparadorFisico: string;
    shaper: string;
    empresario: string;
  };
  historicoEmocional: string;
  historicoLesoes: string[];
  linhaDoTempoCarreira: {
    ano: string;
    titulo: string;
    descricao: string;
  }[];
  mentorId?: string;
}

export interface Mentor {
  id: string;
  nome: string;
  email: string;
  especialidade: string;
  telefone: string;
  regiao: string;
  atletasMaximos: number;
}

export type ONDADimension = 
  | 'identidade'
  | 'flow'
  | 'presenca'
  | 'pressao'
  | 'recuperacao'
  | 'autoconfianca'
  | 'clareza'
  | 'motivacao'
  | 'ecologia'
  | 'legado';

export interface DiagnosticoScore {
  identidade: number;
  flow: number;
  presenca: number;
  pressao: number;
  recuperacao: number;
  autoconfianca: number;
  clareza: number;
  motivacao: number;
  ecologia: number;
  legado: number;
}

export interface DiagnosticoQuestao {
  id: string;
  dimensao: ONDADimension;
  pergunta: string;
  peso: number;
}

export interface DiagnosticoResposta {
  dimensao: ONDADimension;
  valor: number; // 0 a 10
}

export interface TemporadaEvento {
  id: string;
  titulo: string;
  tipo: 'campeonato' | 'treino' | 'viagem' | 'checkpoint' | 'sessao';
  dataInicio: string; // YYYY-MM-DD
  dataFim: string; // YYYY-MM-DD
  localizacao: string;
  descricao: string;
  status: 'concluido' | 'agendado' | 'em_andamento';
  resultado?: string;
  correlacaoEmocional?: string;
}

export interface DiarioRegistro {
  id: string;
  data: string; // YYYY-MM-DD
  energia: number; // 1-10
  confianca: number; // 1-10
  clareza: number; // 1-10
  presenca: number; // 1-10
  motivacao: number; // 1-10
  ansiedade: number; // 1-10
  recuperacao: number; // 1-10
  comoEstouHoje: string;
  audioMockUri?: string;
  videoMockUri?: string;
}

export interface Session {
  session_id: string;
  athlete_id: string;
  started_at: string;
  ended_at: string | null;
  initial_state: string;
  recommended_activation: string;
  activation_executed: string;
  completed: boolean;
  final_state: string;
  feedback: string;
  metadata: any;
}

export interface ProtocoloUtilizacao {
  id: string;
  protocoloTipo: 'FLOW' | 'PRESENCA' | 'RESET' | 'IGNITION' | 'DEEP_REST' | 'THE_ZONE';
  data: string;
  duracaoMinutos: number;
  focoAntes: number; // 1-10
  focoDepois: number; // 1-10
  impactoEmocional: string;
}

export interface RelatorioPosEvento {
  id: string;
  eventoId: string;
  eventoNome: string;
  resultado: string;
  emocoesPre: string;
  emocoesDurante: string;
  emocoesPos: string;
  aprendizados: string;
  ajustesMindset: string;
  dataRegistro: string;
}

export interface ItemDocumentario {
  id: string;
  titulo: string;
  descricao: string;
  tipo: 'foto' | 'video' | 'depoimento' | 'relatorio' | 'resultado';
  mediaUrl: string;
  data: string;
  categoria: string;
}

export interface ConteudoMidia {
  id: string;
  titulo: string;
  categoria: 'meditacao' | 'visualizacao' | 'audio' | 'treinamento' | 'aula';
  duracao: string;
  thumbnailUrl: string;
  descricao: string;
  audioUrl?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
}

export interface MetricasAvancadas {
  tempoRecuperacaoHoras: number;
  indicePresenca: number; // 0-100%
  indiceFlow: number; // 0-100%
  evolucaoConfianca: { data: string; valor: number }[];
  correlacoesCompetitivas: {
    estadoPre: string;
    resultado: string;
    impactoPos: number;
  }[];
}
