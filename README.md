# PASSA OU REPASSA: O Desafio Bíblico

Aplicação web local e estática para revisão da Escola Bíblica Dominical em formato de game show.

O projeto foi feito para funcionar sem build, sem instalação de dependências front-end e sem internet. Ele usa HTML, CSS, JavaScript com ES Modules, Canvas, localStorage e Web Audio API.

## Como Abrir Localmente

Opção simples:

1. Abra a pasta do projeto.
2. Abra o arquivo `index.html` no navegador.

Opção recomendada:

1. Abra o Terminal na pasta do projeto.
2. Rode:

```bash
python3 -m http.server 8000
```

3. Acesse:

```text
http://localhost:8000
```

A opção com servidor local é a mais parecida com o GitHub Pages e evita limitações de alguns navegadores ao abrir módulos JavaScript direto pelo arquivo.

## Como Publicar no GitHub Pages

1. Crie um repositório no GitHub.
2. Envie para o repositório os arquivos e pastas do projeto.
3. No GitHub, abra **Settings**.
4. Vá em **Pages**.
5. Em **Build and deployment**, escolha:
   - **Source:** Deploy from a branch
   - **Branch:** `main`
   - **Folder:** `/root`
6. Salve.

Depois de alguns instantes, o GitHub Pages exibirá a URL pública do jogo.

## Como Importar Nova Planilha de Perguntas

Use o importador reutilizável:

```bash
python3 tools/import_questions_from_xlsx.py "/caminho/da/planilha.xlsx"
```

Ele atualiza automaticamente:

```text
src/data/questions.js
```

E gera um relatório em:

```text
work/question-import-report.json
```

Depois de importar, recarregue a aplicação no navegador.

## Como Importar Nova Planilha de Desafios

Use o importador reutilizável:

```bash
python3 tools/import_challenges_from_xlsx.py "/caminho/da/planilha.xlsx"
```

Ele atualiza automaticamente:

```text
src/data/challenges.js
```

E gera um relatório em:

```text
work/challenge-import-report.json
```

Depois de importar, recarregue a aplicação no navegador.

## Estrutura Principal

```text
index.html
styles/
src/
tools/
work/
```

`src/data/questions.js` e `src/data/challenges.js` são os bancos gerados pelos importadores.

## Backup e Publicação

Para usar em outro computador ou publicar no GitHub Pages, copie a pasta inteira do projeto ou envie os arquivos listados acima para o repositório.
