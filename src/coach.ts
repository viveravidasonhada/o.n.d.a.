export interface CoachRecommendation {
  initialState: string;
  recommendedTransition: string;
  recommendedActivationId: string;
  coachMessage: string;
  methodologicalJustification: string;
}

export interface TransitionRule {
  initialState: string;
  targetState: string;
  transitionName: string;
  activationId: string;
  messageTemplate: string;
  justification: string;
}

export const transitionRules: Record<string, TransitionRule> = {
  'Hipervigilância': {
    initialState: 'Hipervigilância',
    targetState: 'Prontidão Competitiva',
    transitionName: 'Hipervigilância → Prontidão Competitiva',
    activationId: 'RESET',
    messageTemplate: 'Seu check-in indica um estado de hipervigilância. Antes de competir, vamos reduzir essa ativação excessiva para recuperar estabilidade e foco. Recomendo iniciar o Protocolo RESET.',
    justification: 'Ativação parassimpática rápida para controle de ansiedade aguda e hiperativação.'
  },
  'Letargia': {
    initialState: 'Letargia',
    targetState: 'Prontidão Competitiva',
    transitionName: 'Letargia → Prontidão Competitiva',
    activationId: 'IGNITION',
    messageTemplate: 'Seu check-in indica um estado de letargia. Precisamos elevar rapidamente seu nível de energia e alerta. Recomendo iniciar o Protocolo IGNITION.',
    justification: 'Aumento temporário da ativação fisiológica por meio de estímulo respiratório.'
  },
  'Hipercontrole': {
    initialState: 'Hipercontrole',
    targetState: 'Instinto Automatizado',
    transitionName: 'Hipercontrole → Instinto Automatizado',
    activationId: 'PRESENCA',
    messageTemplate: 'Identificamos um estado de hipercontrole. Vamos afastar as distrações mecânicas e focar no instinto e no ambiente. Recomendo iniciar o Protocolo PRESENÇA.',
    justification: 'Direcionamento atencional externo para redução da interferência consciente no gesto motor.'
  },
  'Fadiga': {
    initialState: 'Fadiga',
    targetState: 'Recuperação Parassimpática',
    transitionName: 'Fadiga → Recuperação Parassimpática',
    activationId: 'DEEP_REST',
    messageTemplate: 'Seu sistema registra fadiga profunda. É essencial pausar e permitir uma recuperação celular antes da próxima exigência. Recomendo iniciar o Protocolo DEEP REST.',
    justification: 'Protocolo de relaxamento (NSDR) para recuperação energética e mental profunda.'
  },
  'Dispersão': {
    initialState: 'Dispersão',
    targetState: 'Flow Absoluto',
    transitionName: 'Dispersão → Flow Absoluto',
    activationId: 'THE_ZONE',
    messageTemplate: 'Você relatou dispersão. Vamos ancorar sua atenção e silenciar ruídos para um estado de flow imediato. Recomendo iniciar o Protocolo THE ZONE.',
    justification: 'Estreitamento absoluto de foco atencional e canalização de prontidão ótima.'
  }
};

export function getCoachRecommendation(
  currentState: string,
  history?: any[]
): CoachRecommendation {
  const rule = transitionRules[currentState];
  
  if (!rule) {
    return {
      initialState: currentState,
      recommendedTransition: 'Neutro → Prontidão',
      recommendedActivationId: 'RESET',
      coachMessage: 'Vamos calibrar seu estado atual para garantir máxima prontidão. Recomendo o Protocolo RESET.',
      methodologicalJustification: 'Reset padrão para regulação basal.'
    };
  }

  return {
    initialState: rule.initialState,
    recommendedTransition: rule.transitionName,
    recommendedActivationId: rule.activationId,
    coachMessage: rule.messageTemplate,
    methodologicalJustification: rule.justification
  };
}
