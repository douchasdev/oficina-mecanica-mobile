# Projeto Final — Sistema de Gestão para Oficinas Mecânicas

> Documento-guia de desenvolvimento. Fonte de verdade para escopo, arquitetura e checklist de entrega.
> Tema **8** do PDF `Temas para o Projeto Final.pdf` (UTFPR — Campus Santa Helena).

---

## 1. Visão geral

App mobile (React Native) para uma rede de oficinas mecânicas centralizar manutenção e
reparação de veículos: agendamentos, ordens de serviço, orçamentos, peças e histórico.

**Perfis de usuário (roles):**

| Perfil | Responsabilidades principais |
|--------|------------------------------|
| **Cliente** | Cadastra veículos, solicita agendamentos, aprova/rejeita orçamentos, consulta histórico |
| **Mecânico** | Registra diagnósticos/serviços, atualiza status das ordens de serviço |
| **Administrador** | Gerencia agendamentos, elabora orçamentos, visão geral da operação |

---

## 2. Requisitos funcionais do tema (obrigatórios — PDF)

| # | Requisito | Tela/módulo responsável |
|---|-----------|-------------------------|
| RF1 | Cliente faz cadastro e autenticação | Auth (Login/Registro) |
| RF2 | Cliente cadastra/gerencia veículos (modelo, placa, ano) | Veículos |
| RF3 | Cliente solicita agendamento de manutenção/reparação | Agendamentos |
| RF4 | Admin visualiza e gerencia agendamentos | Agendamentos (admin) |
| RF5 | Mecânico cadastra diagnósticos e serviços necessários | Ordem de Serviço |
| RF6 | Sistema elabora orçamentos (peças, serviços, valores) | Orçamentos |
| RF7 | Cliente visualiza e aprova/rejeita orçamentos | Orçamentos (cliente) |
| RF8 | Mecânico atualiza status das ordens de serviço | Ordem de Serviço |
| RF9 | Cliente consulta histórico de manutenções do veículo | Histórico |

---

## 3. Requisitos técnicos obrigatórios (disciplina) — rastreabilidade

Cada requisito técnico **deve** aparecer no código. Esta tabela é o checklist de nota.

| # | Requisito técnico | Onde será implementado |
|---|-------------------|------------------------|
| RT1 | Interface mobile estruturada e organizada | Design system em `src/theme`, componentes reutilizáveis |
| RT2 | Navegação com React Navigation | `src/navigation` — Stack + Bottom Tabs + fluxo por role |
| RT3 | Componentes + gerenciamento de estado | Context API (`AuthContext`, etc.) + hooks customizados |
| RT4 | Listas performáticas (FlatList/SectionList) | Lista de veículos, agendamentos, ordens, histórico |
| RT5 | Consumo de API externa + requisições assíncronas | FIPE (marcas/modelos/anos) + ViaCEP (endereço) |
| RT6 | Persistência local simples (AsyncStorage) | Sessão/token, usuário logado, preferências |
| RT7 | Persistência com SQLite | Banco principal: usuários, veículos, agendamentos, OS, orçamentos |
| RT8 | Câmera para captura de imagens | Fotos do veículo/avaria na OS (`expo-camera`/`expo-image-picker`) |
| RT9 | GPS e mapas / geolocalização | Localização da oficina e do cliente (`expo-location` + `react-native-maps`) |
| RT10 | Tratamento de erros e validações | Camada de validação em formulários + try/catch + feedback de erro |
| RT11 | Boas práticas de arquitetura | Separação em camadas (ver seção 5) |

> **Regra de ouro:** nenhum requisito técnico pode ficar "escondido" numa tela que ninguém
> acessa. Cada um precisa estar num fluxo navegável e demonstrável.

---

## 4. Stack tecnológica

- **Runtime:** Expo (SDK mais recente) — simplifica câmera, mapas, localização e SQLite.
- **Linguagem:** JavaScript (ou TypeScript, se preferir — recomendado).
- **Navegação:** `@react-navigation/native`, `native-stack`, `bottom-tabs`.
- **Estado:** Context API + `useReducer`/hooks. (Alternativa: Zustand.)
- **Banco local:** `expo-sqlite`.
- **Chave-valor:** `@react-native-async-storage/async-storage`.
- **Câmera/Imagens:** `expo-camera`, `expo-image-picker`.
- **Mapas/GPS:** `react-native-maps`, `expo-location`.
- **HTTP:** `fetch` nativo (ou `axios`).
- **Formulários/validação:** validação manual ou `yup` + `react-hook-form`.

### APIs externas (RT5) — reais e gratuitas, aderentes ao domínio

- **FIPE** (`https://parallelum.com.br/fipe/api/v1/carros/marcas`): popular marca → modelo →
  ano no cadastro de veículo. Encaixe perfeito com RF2.
- **ViaCEP** (`https://viacep.com.br/ws/{cep}/json/`): autopreenchimento de endereço no
  cadastro do cliente/oficina.

---

## 5. Arquitetura e estrutura de pastas (RT11)

```
src/
├── api/              # Clientes HTTP das APIs externas (fipeApi.js, viaCepApi.js)
├── components/       # Componentes reutilizáveis (Button, Input, Card, EmptyState...)
├── contexts/         # AuthContext, ThemeContext
├── database/         # SQLite: conexão, migrations, DAOs por entidade
│   ├── connection.js
│   ├── migrations.js
│   └── repositories/ # vehicleRepo, appointmentRepo, serviceOrderRepo, budgetRepo
├── hooks/            # Hooks customizados (useVehicles, useAppointments...)
├── navigation/       # Navegadores e rotas por perfil
├── screens/          # Telas agrupadas por domínio
│   ├── auth/
│   ├── vehicles/
│   ├── appointments/
│   ├── serviceOrders/
│   ├── budgets/
│   └── history/
├── services/         # Regras de negócio (orçamento, status da OS)
├── storage/          # Wrapper do AsyncStorage
├── theme/            # Cores, espaçamentos, tipografia (design system)
├── utils/            # Validações, formatadores (placa, moeda, CEP, data)
└── App.js
```

**Princípios:**
- Telas não falam direto com SQLite — passam por `repositories`/`services`.
- Validação e formatação ficam em `utils`, reaproveitadas por todos os formulários.
- Nada de lógica de negócio dentro de componentes de UI.

---

## 6. Modelo de dados (SQLite — RT7)

```
users(id, name, email, password_hash, role, phone, cep, address, created_at)
vehicles(id, user_id FK, brand, model, year, plate, color, created_at)
appointments(id, vehicle_id FK, user_id FK, requested_date, description,
             status, latitude, longitude, created_at)
service_orders(id, appointment_id FK, mechanic_id FK, diagnosis, status,
               started_at, finished_at)
service_order_photos(id, service_order_id FK, uri, created_at)
budgets(id, service_order_id FK, status, total, created_at)   -- status: pending/approved/rejected
budget_items(id, budget_id FK, type, description, quantity, unit_price) -- type: part/service
```

**Status da OS (RF8):** `aguardando` → `em_diagnostico` → `aguardando_aprovacao` →
`em_execucao` → `concluida` → `entregue`.

**Histórico (RF9):** consulta de OS concluídas por veículo (JOIN vehicles + service_orders + budgets).

---

## 7. Navegação (RT2)

```
AuthStack (não logado)
 ├── Login
 └── Registro

AppTabs (logado) — abas variam por role
 ├── [Cliente]  Veículos · Agendamentos · Orçamentos · Histórico · Perfil
 ├── [Mecânico] Ordens de Serviço · Perfil
 └── [Admin]    Agendamentos · Orçamentos · Perfil

Stacks internas (ex.: Veículos → DetalheVeículo → NovoVeículo)
```

Decisão de fluxo: após login, `AuthContext` define o role e a navegação monta as abas corretas.

---

## 8. Telas e onde cada requisito técnico aparece

| Tela | Requisitos funcionais | Requisitos técnicos demonstrados |
|------|----------------------|----------------------------------|
| Login / Registro | RF1 | RT6 (token), RT10 (validação), RT5 (ViaCEP no registro) |
| Lista de Veículos | RF2 | RT4 (FlatList), RT7 (SQLite) |
| Novo/Editar Veículo | RF2 | RT5 (FIPE), RT10 (validação de placa/ano), RT7 |
| Agendamentos | RF3, RF4 | RT4, RT7, RT9 (local do atendimento no mapa) |
| Mapa da Oficina | — | RT9 (GPS + react-native-maps) |
| Ordem de Serviço | RF5, RF8 | RT7, RT8 (foto da avaria), RT3 (estado do status) |
| Orçamento | RF6, RF7 | RT7, RT3, RT10 |
| Histórico | RF9 | RT4 (SectionList por veículo), RT7 |

---

## 9. Tratamento de erros e validações (RT10)

- **Formulários:** campos obrigatórios, formato de e-mail, placa (padrão Mercosul/antigo),
  ano (1900–ano atual), CEP numérico, valores monetários positivos.
- **Rede:** `try/catch` em toda chamada de API, timeout, estado de loading e mensagem de erro
  amigável; tratar offline (FIPE/ViaCEP indisponível → permitir preenchimento manual).
- **Banco:** tratar falhas de migration/insert; nunca deixar exceção estourar na UI.
- **UI:** estados de `loading`, `empty` e `error` em todas as listas.

---

## 10. Ordem de implementação sugerida

1. **Setup:** criar projeto Expo, instalar dependências, estrutura de pastas, tema base.
2. **Banco:** conexão SQLite + migrations + repositories.
3. **Auth:** Context, telas de login/registro, persistência de sessão (AsyncStorage).
4. **Navegação:** stacks + tabs por role.
5. **Veículos:** CRUD + integração FIPE + validações.
6. **Agendamentos:** CRUD + mapa/GPS.
7. **Ordem de Serviço:** diagnóstico, status, câmera.
8. **Orçamentos:** itens, total, aprovação/rejeição.
9. **Histórico:** SectionList + consultas.
10. **Polimento:** tratamento de erros, estados vazios, revisão de arquitetura e UI.

---

## 11. Checklist final de entrega

### Requisitos técnicos
- [x] RT1 — Interface estruturada e design system
- [x] RT2 — React Navigation (stack + tabs)
- [x] RT3 — Componentes + gerenciamento de estado (Context)
- [x] RT4 — FlatList **e** SectionList em uso
- [x] RT5 — Consumo de API externa (FIPE/ViaCEP) com async
- [x] RT6 — AsyncStorage (sessão/preferências)
- [x] RT7 — SQLite (banco principal)
- [x] RT8 — Câmera capturando imagem real
- [x] RT9 — GPS + mapa funcionando
- [x] RT10 — Validações e tratamento de erros em todo fluxo
- [x] RT11 — Arquitetura em camadas, código organizado

### Requisitos funcionais
- [x] RF1–RF9 implementados e navegáveis (ver seção 2)

### Qualidade
- [x] App roda sem crash nos 3 perfis
- [x] Estados de loading/empty/error em todas as listas
- [x] README com instruções de execução
- [x] Sem credenciais/segredos hardcoded sensíveis

---

## 12. Decisões confirmadas

- **Linguagem:** TypeScript.
- **Runtime:** React Native + **Expo Go**.
- **Gerenciamento de estado:** Context API + hooks.
- **Autenticação:** local no SQLite (senha com hash), sem backend próprio.
- **Entrega:** individual — **Douglas Rezende Chagas**.
