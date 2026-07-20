-- ============================================================================
-- O.N.D.A. PROJECT - SUPABASE V2.0 MIGRATION - SEED
-- ============================================================================

-- 1. SEED SCRIPT (State Definitions)
INSERT INTO public.state_definitions (code, name, category, description)
VALUES 
('HIPERVIGILANCIA', 'Hipervigilância', 'Cognitivo', 'Estado de alerta excessivo, tensão e resposta exagerada a estímulos.'),
('LETARGIA', 'Letargia', 'Fisiológico', 'Estado de baixa energia, fadiga mental e física.'),
('ANSIEDADE', 'Ansiedade', 'Emocional', 'Estado de apreensão, nervosismo e preocupação excessiva.'),
('FLUXO', 'Estado de Fluxo', 'Ótimo', 'Imersão total, foco e desempenho máximo (The Zone).')
ON CONFLICT (code) DO NOTHING;

-- 2. SEED SCRIPT (Transition Definitions)
INSERT INTO public.transition_definitions (code, name, description)
VALUES 
('HIPER_TO_RESET', 'Hipervigilância para RESET', 'Redução do tônus simpático para controle de ansiedade aguda.'),
('LETARGIA_TO_IGNITION', 'Letargia para IGNITION', 'Estimulação simpática para aumento de energia e prontidão.')
ON CONFLICT (code) DO NOTHING;

-- 3. SEED SCRIPT (Activation Definitions)
INSERT INTO public.activation_definitions (code, name, route, category, description, estimated_duration)
VALUES 
('RESET', 'Protocolo RESET', 'activations/reset', 'Regulação Parassimpática', 'Ativação parassimpática rápida para controle de ansiedade aguda e hiperativação.', 120),
('IGNITION', 'Protocolo IGNITION', 'activations/ignition', 'Estimulação Simpática', 'Aumento temporário da ativação fisiológica por meio de estímulo respiratório.', 180),
('PRESENCA', 'Protocolo PRESENÇA', 'activations/presenca', 'Foco Externo', 'Direcionamento atencional externo para redução da interferência consciente no gesto motor.', 300),
('DEEP_REST', 'Protocolo DEEP REST', 'activations/deep_rest', 'Recuperação Profunda', 'Protocolo de relaxamento (NSDR) para recuperação energética e mental profunda.', 900),
('THE_ZONE', 'Protocolo THE ZONE', 'activations/the_zone', 'Prontidão Ótima', 'Estreitamento absoluto de foco atencional e canalização de prontidão ótima.', 420)
ON CONFLICT (code) DO NOTHING;
