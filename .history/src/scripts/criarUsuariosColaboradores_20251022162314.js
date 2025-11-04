// 🔥 SCRIPT PARA CRIAR USUÁRIOS DOS COLABORADORES EM MASSA
// COM FILTRO POR FILIAL/MATRIZ
// Cole este arquivo em: src/scripts/criarUsuariosColaboradores.js

import { createClient } from '@supabase/supabase-js'

// ⚙️ CONFIGURAÇÕES
const SUPABASE_URL = 'https://biiauahstqfmqixtttgk.supabase.co' // 👈 COLE AQUI
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJpaWF1YWhzdHFmbXFpeHR0dGdrIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0MjkzMTU2MiwiZXhwIjoyMDU4NTA3NTYyfQ.96ByERHKFXYmxD41rtydIN4Q9QLhb8VhXaeeplmQylA' // 👈 COLE AQUI (Service Role, NÃO anon key!)
const SENHA_PADRAO = 'Flapa@2025' // 👈 SENHA PADRÃO PARA TODOS
const DOMINIO_EMAIL = '@flapa.com.br' // 👈 DOMÍNIO PADRÃO

João da Silva      → joao.silva@fiapa.com.br
Maria Santos       → maria.santos@fiapa.com.br
Pedro José         → pedro.jose@fiapa.com.br
Ana                → ana@fiapa.com.br
```

### ✅ **2. Evita emails duplicados:**
```
João Silva (1º)    → joao.silva@fiapa.com.br
João Silva (2º)    → joao.silva1@fiapa.com.br
João Silva (3º)    → joao.silva2@fiapa.com.br
```

### ✅ **3. Atualiza a tabela colaboradores:**
- Salva o email gerado na coluna `email`

### ✅ **4. Cria usuário + perfil:**
- Cria no Supabase Auth
- Vincula ao colaborador
- Define tipo como 'colaborador'

---

## 📥 DOWNLOAD:

**[criarUsuariosColaboradores-COMPLETO.js](computer:///mnt/user-data/outputs/criarUsuariosColaboradores-COMPLETO.js)**

---

## 🚀 COMO USAR:

### **1️⃣ Colocar no projeto:**
```
src/scripts/criarUsuariosColaboradores.js