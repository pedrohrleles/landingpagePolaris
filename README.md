# Landing page — Polaris RH

Página interativa da Polaris no estilo dos sites premiados (ex.: landonorris.com): P da Polaris em 3D (WebGL)
que gira com o mouse e acompanha a rolagem, tela de carregamento, gotas que seguem o cursor no topo,
cenas que travam na tela (manifesto, janela 3D com prints, cartas por perfil), módulos na horizontal com
demonstrações clicáveis, galeria de prints em parallax, celulares em leque, constelação da jornada e lista de conformidade.

## Rodar

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # gera a pasta dist/ (estática, sobe em qualquer host)
```

## Stack

- [Vite](https://vite.dev) (sem framework, HTML + JS puro)
- [GSAP](https://gsap.com) + ScrollTrigger para as cenas de rolagem
- [Lenis](https://lenis.darkroom.engineering) para a rolagem suave
- [Three.js](https://threejs.org) para o P em 3D
- Fonte: Plus Jakarta Sans (variável)

## Onde mexer

| O quê | Arquivo |
| --- | --- |
| Textos e estrutura das seções | `index.html` |
| Cores, tipografia e layout | `src/style.css` (tokens no topo) |
| P em 3D (forma, material, luzes) | `src/polaris3d.js` |
| Carregamento, cenas de rolagem, cursor, gotas, marquee | `src/main.js` |
| Demonstrações dos módulos (ponto, funil, férias, cursos, clima, assinatura) | `src/demos.js` |

## Prints (IMG1 a IMG12)

Coloque os arquivos em `public/prints/` com os nomes `img1.png` até `img12.png` (também aceita `.jpg` e `.webp`).
A página troca o espaço reservado pela imagem sozinha. A lista do que vai em cada um está em `public/prints/LEIA-ME.txt`.

## Links para conferir antes de publicar

- Botão **Entrar** e "Já sou cliente": `https://app.polarisrh.com.br` (tirado do PulsaRH).
- Botão **Agendar uma demonstração**: `mailto:contato@polarisrh.com.br` — **e-mail provisório**, troque pelo endereço
  ou formulário real em `index.html` (procure por `mailto:`).

## Acessibilidade

- Com "reduzir movimento" ativado no sistema, a página desliga a rolagem suave, o pin e as animações automáticas.
- Abaixo de 900px os módulos, as cartas e a jornada ficam empilhados na vertical.
- Sem WebGL, a página funciona normalmente sem o P em 3D.
