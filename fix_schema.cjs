const fs = require('fs');
let text = fs.readFileSync('01_schema.sql', 'utf8');

text = text.replace(/CREATE TRIGGER set_updated_at_profiles/g, 'DROP TRIGGER IF EXISTS set_updated_at_profiles ON public.profiles;\nCREATE TRIGGER set_updated_at_profiles');
text = text.replace(/CREATE TRIGGER set_updated_at_sessions/g, 'DROP TRIGGER IF EXISTS set_updated_at_sessions ON public.sessions;\nCREATE TRIGGER set_updated_at_sessions');
text = text.replace(/CREATE TRIGGER set_updated_at_journals/g, 'DROP TRIGGER IF EXISTS set_updated_at_journals ON public.journals;\nCREATE TRIGGER set_updated_at_journals');
text = text.replace(/CREATE TRIGGER set_updated_at_diagnostics/g, 'DROP TRIGGER IF EXISTS set_updated_at_diagnostics ON public.diagnostics;\nCREATE TRIGGER set_updated_at_diagnostics');

// For policies:
text = text.replace(/CREATE POLICY "([^"]+)" ON public\.([\w_]+)/g, 'DROP POLICY IF EXISTS "$1" ON public.$2;\nCREATE POLICY "$1" ON public.$2');

fs.writeFileSync('01_schema.sql', text);
