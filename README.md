# 🔧 Oficina Mecânica — App de Gestão

Aplicativo mobile (React Native + Expo + TypeScript) para gestão de serviços de uma rede de
oficinas mecânicas. Projeto final da disciplina — **Tema 8** (UTFPR, Campus Santa Helena).

**Autor:** Douglas Rezende Chagas

---

## Funcionalidades

- **Clientes:** cadastro/login, gestão de veículos, solicitação de agendamentos,
  aprovação/rejeição de orçamentos, histórico de manutenções.
- **Mecânicos:** diagnósticos, fotos do veículo, elaboração de orçamentos, atualização do
  status das ordens de serviço.
- **Administradores:** gestão de agendamentos (confirmar/cancelar), abertura de ordens de
  serviço e orçamentos.

## Stack e recursos técnicos

| Recurso | Tecnologia |
|---------|-----------|
| Navegação | React Navigation (stack + bottom tabs por perfil) |
| Estado | Context API + hooks |
| Listas | FlatList e SectionList |
| API externa | FIPE (marcas/modelos) e ViaCEP (endereço) |
| Chave-valor | AsyncStorage (sessão) |
| Banco local | SQLite (expo-sqlite) |
| Câmera | expo-camera |
| GPS / Mapas | expo-location + react-native-maps |

## Como executar

```bash
npm install
npx expo start
```

Abra no **Expo Go** (Android/iOS) escaneando o QR Code, ou rode num emulador:

```bash
npm run android   # emulador/dispositivo Android
npm run ios       # simulador iOS (macOS)
```

> Câmera e GPS exigem dispositivo físico ou emulador com esses recursos habilitados.

## Usuários de demonstração

Criados automaticamente no primeiro uso (senha: `123456`):

- **Admin:** `admin@oficina.com`
- **Mecânico:** `mecanico@oficina.com`
- **Cliente:** crie pela tela de cadastro.

## Estrutura

Veja `DOCUMENTACAO.md` para a arquitetura completa, modelo de dados e rastreabilidade de
todos os requisitos.

```
src/
├── api/           # Clientes HTTP (FIPE, ViaCEP)
├── components/    # UI reutilizável
├── contexts/      # AuthContext
├── database/      # SQLite: conexão, migrations, repositories
├── navigation/    # Navegadores por perfil
├── screens/       # Telas por domínio
├── storage/       # AsyncStorage
├── theme/         # Design system
├── types/         # Tipos de domínio
└── utils/         # Validações e formatadores
```

## Fluxo de demonstração sugerido

1. Cadastre um **cliente** e adicione um **veículo** (marca/modelo via FIPE).
2. Crie um **agendamento** marcando o local no mapa (GPS).
3. Entre como **admin**, confirme o agendamento (abre a OS).
4. Entre como **mecânico**, registre o diagnóstico, tire uma **foto** e monte o **orçamento**.
5. Volte como **cliente** e **aprove** o orçamento.
6. Mecânico marca a OS como **concluída** → aparece no **histórico** do cliente.
