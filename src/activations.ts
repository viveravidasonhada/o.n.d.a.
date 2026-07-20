export interface ActivationStep {
  name: string;
  durationSeconds?: number;
  instruction: string;
  subInstruction?: string;
  animation?: 'breathe' | 'pulse' | 'static' | 'scan' | 'focus';
}

export interface ActivationConfig {
  id: string;
  code: string;
  name: string;
  objective: string;
  estimatedTimeMin: number;
  category: string;
  targetState: string;
  transition: string;
  steps: ActivationStep[];
  feedbackOptions: string[];
}

export const activationsLibrary: Record<string, ActivationConfig> = {
  'RESET': {
    id: 'RESET',
    code: 'ACT-0001',
    name: 'Protocolo RESET',
    objective: 'Facilitar a transição do estado de Hipervigilância para o estado de Prontidão Competitiva por meio de uma intervenção respiratória breve.',
    estimatedTimeMin: 3,
    category: 'Respiração / Foco',
    targetState: 'Hipervigilância',
    transition: 'Hipervigilância → Prontidão Competitiva',
    feedbackOptions: ['Ainda acelerado', 'Mais estável', 'Pronto para competir'],
    steps: [
      {
        name: 'Preparação',
        durationSeconds: 15,
        instruction: 'Solte a musculatura dos ombros e afrouxe a mandíbula.',
        subInstruction: 'Firme os pés no chão. Encontre uma posição estável.',
        animation: 'static'
      },
      {
        name: 'Aterramento',
        durationSeconds: 15,
        instruction: 'Foque o olhar em um ponto fixo ou feche os olhos.',
        subInstruction: 'Prepare-se para iniciar a respiração.',
        animation: 'static'
      },
      {
        name: 'Respiração',
        durationSeconds: 120, // 2 minutes
        instruction: 'Suspiro Fisiológico Duplo',
        subInstruction: 'Duas inalações curtas e rápidas pelo nariz. Exalação longa e controlada pela boca.',
        animation: 'breathe'
      },
      {
        name: 'Integração',
        durationSeconds: 20,
        instruction: 'Retorne a atenção à percepção de estabilidade.',
        subInstruction: 'Sinta o centro de gravidade do seu corpo.',
        animation: 'static'
      },
      {
        name: 'Encerramento',
        durationSeconds: 10,
        instruction: 'Respiração estável. Corpo disponível. Atenção no presente.',
        subInstruction: 'Você está pronto.',
        animation: 'static'
      }
    ]
  },
  'IGNITION': {
    id: 'IGNITION',
    code: 'ACT-0002',
    name: 'Protocolo IGNITION',
    objective: 'Facilitar a transição do estado de Letargia para o estado de Prontidão Competitiva por meio de uma intervenção breve de ativação fisiológica e corporal.',
    estimatedTimeMin: 3,
    category: 'Respiração / Movimento',
    targetState: 'Letargia',
    transition: 'Letargia → Prontidão Competitiva',
    feedbackOptions: ['Ainda lento', 'Mais desperto', 'Pronto para iniciar'],
    steps: [
      {
        name: 'Preparação',
        durationSeconds: 15,
        instruction: 'Fique em pé, peito aberto.',
        subInstruction: 'Tracione os ombros levemente para trás.',
        animation: 'static'
      },
      {
        name: 'Aterramento',
        durationSeconds: 15,
        instruction: 'Contato rápido dos pés no chão.',
        subInstruction: 'Perceba o ambiente em volta com foco amplo.',
        animation: 'static'
      },
      {
        name: 'Respiração',
        durationSeconds: 90,
        instruction: 'Respiração vigorosa e rítmica.',
        subInstruction: 'Puxe o ar com força pelo nariz. Exalação passiva.',
        animation: 'pulse'
      },
      {
        name: 'Integração',
        durationSeconds: 45,
        instruction: 'Neutralidade e observação.',
        subInstruction: 'Sinta o estado de alerta e o aumento da circulação.',
        animation: 'static'
      },
      {
        name: 'Encerramento',
        durationSeconds: 15,
        instruction: 'Solte o ar com um suspiro forte.',
        subInstruction: 'Estabilize a respiração. Movimente o corpo livremente.',
        animation: 'static'
      }
    ]
  },
  'PRESENCA': {
    id: 'PRESENCA',
    code: 'ACT-0003',
    name: 'Protocolo PRESENÇA',
    objective: 'Facilitar a transição do estado de Hipercontrole para o estado de Instinto Automatizado / Flow por meio de direcionamento atencional externo.',
    estimatedTimeMin: 2,
    category: 'Foco / Visualização',
    targetState: 'Hipercontrole',
    transition: 'Hipercontrole → Instinto Automatizado',
    feedbackOptions: ['Ainda travado', 'Mais fluido', 'Pronto para agir'],
    steps: [
      {
        name: 'Preparação',
        durationSeconds: 10,
        instruction: 'Parada. Reset motor.',
        subInstruction: 'Quebre o contato visual com o próprio corpo. Olhe para o alvo ou horizonte.',
        animation: 'static'
      },
      {
        name: 'Aterramento',
        durationSeconds: 10,
        instruction: 'Suspiro rápido.',
        subInstruction: 'Libere a tensão no pescoço e braços.',
        animation: 'static'
      },
      {
        name: 'Direcionamento',
        durationSeconds: 30,
        instruction: 'Foco exclusivamente externo.',
        subInstruction: 'Onde está o alvo? Sinta o equipamento como extensão do corpo.',
        animation: 'focus'
      },
      {
        name: 'Intervenção',
        durationSeconds: 30,
        instruction: 'Atravesse o alvo.',
        subInstruction: 'Esqueça a mecânica. Visualize a trajetória.',
        animation: 'focus'
      },
      {
        name: 'Encerramento',
        durationSeconds: 10,
        instruction: 'Solta. Go.',
        subInstruction: 'Ação rápida e instintiva.',
        animation: 'static'
      }
    ]
  },
  'DEEP_REST': {
    id: 'DEEP_REST',
    code: 'ACT-0004',
    name: 'Protocolo DEEP REST',
    objective: 'Promover um estado profundo de recuperação parassimpática (NSDR) para restaurar energia física e clareza mental.',
    estimatedTimeMin: 15,
    category: 'Relaxamento / Auto-observação',
    targetState: 'Fadiga',
    transition: 'Fadiga Decisória → Recuperação Parassimpática',
    feedbackOptions: ['Completo', 'Parcial', 'Nenhum'],
    steps: [
      {
        name: 'Preparação',
        durationSeconds: 60,
        instruction: 'Deite-se de barriga para cima.',
        subInstruction: 'Braços ao lado do corpo, palmas para cima, olhos fechados. Bloqueie a luz.',
        animation: 'static'
      },
      {
        name: 'Aterramento',
        durationSeconds: 60,
        instruction: 'Respirações profundas.',
        subInstruction: 'Solte todo o peso do corpo contra o solo a cada exalação.',
        animation: 'breathe'
      },
      {
        name: 'Intervenção Principal',
        durationSeconds: 600, // 10 minutes scan
        instruction: 'Escaneamento Corporal.',
        subInstruction: 'Apenas observe o corpo respirar. Siga a atenção guiada mentalmente pelas partes do corpo.',
        animation: 'scan'
      },
      {
        name: 'Integração',
        durationSeconds: 120, // 2 minutes
        instruction: 'Sensação de gravidade.',
        subInstruction: 'Sinta o corpo pesado e totalmente solto. Descanse.',
        animation: 'static'
      },
      {
        name: 'Encerramento',
        durationSeconds: 60,
        instruction: 'Retorno gradual.',
        subInstruction: 'Micro-movimentos nas extremidades. Abra os olhos suavemente.',
        animation: 'static'
      }
    ]
  },
  'THE_ZONE': {
    id: 'THE_ZONE',
    code: 'ACT-0005',
    name: 'Protocolo THE ZONE',
    objective: 'Canalizar um estado de prontidão ótima para um estreitamento absoluto de foco atencional (Flow).',
    estimatedTimeMin: 1,
    category: 'Visualização / Foco',
    targetState: 'Dispersão',
    transition: 'Prontidão Competitiva → Flow Absoluto',
    feedbackOptions: ['Focado', 'Parcialmente Focado', 'Disperso'],
    steps: [
      {
        name: 'Preparação',
        durationSeconds: 10,
        instruction: 'Isole-se do ruído externo.',
        subInstruction: 'Fixe o olhar rigidamente em um único alvo à distância.',
        animation: 'focus'
      },
      {
        name: 'Respiração',
        durationSeconds: 10,
        instruction: 'Inspiração de comprometimento.',
        subInstruction: 'Uma inalação profunda, seguida de uma exalação firme de ação.',
        animation: 'breathe'
      },
      {
        name: 'Intervenção Principal',
        durationSeconds: 30,
        instruction: 'Foco Ocular Estrito.',
        subInstruction: 'Manutenção da fixação ocular ininterrupta. Silencie a mente.',
        animation: 'focus'
      },
      {
        name: 'Encerramento',
        durationSeconds: 10,
        instruction: 'É agora.',
        subInstruction: 'Quebre a fixação visual com um movimento brusco em direção à ação.',
        animation: 'static'
      }
    ]
  }
};
