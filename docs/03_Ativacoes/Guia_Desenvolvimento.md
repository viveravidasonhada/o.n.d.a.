# GUIA DE DESENVOLVIMENTO DE ATIVAÇÕES

## 1. OBJETIVO
Orientar autores, cientistas e engenheiros sobre como preencher o `Template_Ativacao.md` e transformar as hipóteses metodológicas rigorosas em intervenções práticas, simples e escaláveis no ecossistema O.N.D.A.

## 2. REGRAS DE OURO DA CONSTRUÇÃO
- **O Atleta não é Cobaia nem Estudante:** Nunca use termos como "Nível de Evidência B" ou "Sistema Nervoso Parassimpático" ou "Amígdala" no texto final ou nas interações de uma Ativação. Use "Acalme o corpo", "Abaixe a guarda".
- **Foco Absoluto no Resultado:** Se a Transição visa reduzir o "Hipercontrole", a intervenção não deve pedir que o atleta preste atenção nas pernas. O mecanismo de ação (External Cues) dita a redação do conteúdo.
- **Intervenções Simples:** Menos é mais. O áudio, se existir, não é um podcast. Pausas bem calculadas importam mais do que comandos ininterruptos.

## 3. COMO PREENCHER A ANATOMIA DA ATIVAÇÃO (ESTRUTURA INTERNA)

Para garantir consistência e eficácia, cada fase no `Template_Ativacao.md` possui um propósito rígido:

### Preparação
Deve instruir o posicionamento físico imediato (Ex: "Sente-se com as costas retas", "Feche os olhos", "Mantenha o foco num ponto na parede"). Deve ser rápido e não ultrapassar 15 segundos.

### Aterramento
É a quebra de estado inicial. Tira o cérebro do alerta passado ou da ideação futura. (Ex: Focar no peso do corpo no chão, ou ouvir os sons ao redor sem julgar). 

### Respiração
É o motor da alteração do Sistema Nervoso Autônomo. Especifique a cadência (Ex: Inspirar em 4s, Expirar em 8s). Se a rota é para desacelerar, o foco é a exalação; se é para acelerar, é a inalação forte.

### Direcionamento da Atenção
Deslocamento do foco atencional (Interno para Externo, ou vice-versa, dependendo do objetivo metodológico).

### Intervenção Principal
A essência técnica da Ativação. Pode ser uma ancoragem de memória vitoriosa, uma visualização estratégica do próximo lance, ou o ápice de um exercício respiratório hipóxico (tipo Wim Hof). Deve representar o momento onde a Transição de estado efetivamente acontece.

### Integração
Onde a mudança provocada se sedimenta no corpo do atleta (Ex: "Note como seus ombros caíram e sua visão abriu"). 

### Encerramento
A saída controlada. Nunca devolva um atleta em Deep Rest abruptamente. Traga-o de volta ao nível de vigília competitivo gradualmente e o prepare para a ação.

## 4. DIRETRIZES DE INTEGRAÇÃO TECNOLÓGICA
Os parâmetros estabelecidos no template (Duração, Estado Atual alvo, Metadados de Sucesso) devem ser refletidos fielmente no JSON da aplicação. 
O motor de roteamento do Coach O.N.D.A. buscará a Ativação utilizando essas exatas "Tags". Se a Ativação foi criada para curar "Letargia" e levar à "Prontidão", a API interna de recomendação utilizará esses *flags*.
