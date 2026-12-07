/* ArtProHub · links: galeria, rolagem suave (Lenis), entradas e cenas (GSAP + ScrollTrigger + SplitText), rodapé em cortina.
   Estrutura de animação inspirada na página Encaixe; conteúdo e marca da ArtProHub. */
{
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* Galeria de flyers (funciona mesmo sem GSAP) */
  const items = [
    ["a00", "Yuri", "Campeão Potiguar Série B"], ["a01", "Sammuel", "Flamengo x Bangu · Copa Rio Sub-17"], ["a02", "Joaquim", "Campeão Copa Rio 2026"],
    ["a03", "Cantarin", "Volta Redonda x Boavista"], ["a04", "Ricardinho", "Boavista x Bangu"], ["a05", "Jota", "Boavista x SCFE"],
    ["a06", "Miguel", "Vasco x Boavista"], ["a07", "Marcelo", "Matchday Copa Rio"], ["a08", "CDD", "Santos x Botafogo"],
    ["a09", "Job", "Final Paranaense"], ["a10", "Isaque", "Campeão Copa Paraná"], ["a11", "Fidelis", "Cruzeiro-AL x CRB"],
    ["a12", "Ryan", "Anjos do Céu x Calouros do Ar"], ["a13", "João Afonso", "Contrato renovado"], ["a14", "Kassin", "Boavista x Olaria"], ["a15", "Job", "Arte de gol"],
  ];
  const rail = document.getElementById("rail");
  rail.innerHTML = items.map(([f, n, c]) =>
    `<figure><div class="ph"><img src="img/${f}.jpg" alt="Arte de ${esc(n)}: ${esc(c)}" loading="lazy" width="540" height="960"></div><figcaption><b>${esc(n)}</b>${esc(c)}</figcaption></figure>`).join("");
  const step = (d) => { const f = rail.querySelector("figure"); const w = f ? f.getBoundingClientRect().width + 14 : 260; rail.scrollBy({ left: d * w, behavior: reduce ? "auto" : "smooth" }); };
  document.getElementById("prev").addEventListener("click", () => step(-1));
  document.getElementById("next").addEventListener("click", () => step(1));
  rail.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
  });

  /* Texto que rola no hover */
  document.querySelectorAll("[data-text-roll]").forEach((a) => {
    const t = a.textContent.trim();
    a.innerHTML = `<span class="roll"><span>${esc(t)}</span><span aria-hidden="true">${esc(t)}</span></span>`;
  });

  /* Rodapé em cortina: a caixa tem a altura do rodapé fixo e o recorta */
  const wrap = document.querySelector("[data-curtain-wrap]");
  const footer = document.querySelector("[data-curtain]");
  const fitCurtain = () => { wrap.style.height = footer.offsetHeight + "px"; };
  const roFooter = new ResizeObserver(fitCurtain);
  roFooter.observe(footer);
  fitCurtain();

  /* Marca d'água em letras */
  const mark = document.querySelector("[data-watermark]");
  mark.innerHTML = [...mark.textContent].map((ch) => `<span>${esc(ch)}</span>`).join("");

  const hasGsap = window.gsap && window.ScrollTrigger && window.SplitText;
  if (!hasGsap || reduce) {
    root.classList.remove("js");
    root.classList.add("ready");
  } else {
    gsap.registerPlugin(ScrollTrigger, SplitText);

    /* Lenis ligado ao ticker do GSAP */
    if (window.Lenis) {
      const lenis = new Lenis({ autoRaf: false, anchors: { offset: -84 }, lerp: 0.1 });
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    }

    /* Entrada da hero */
    const ease = "power4.out";
    const intro = gsap.timeline({ defaults: { ease } });
    intro.fromTo(".hero__mark", { opacity: 0, scale: 0.6, rotate: -12 }, { opacity: 1, scale: 1, rotate: 0, duration: 0.9 }, 0);
    document.querySelectorAll("[data-split-load]").forEach((el, i) => {
      SplitText.create(el, {
        type: "lines,words", mask: "lines", autoSplit: true,
        onSplit(self) {
          gsap.set(el, { visibility: "visible" });
          return gsap.from(self.words, { yPercent: 115, duration: 1.1, stagger: 0.045, ease, delay: 0.15 + i * 0.25 });
        },
      });
    });
    intro.fromTo(".hero__sub", { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.9 }, 0.45);
    intro.fromTo(".links > *", { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 0.9, stagger: 0.09 }, 0.55)
      .fromTo(".hero__trust", { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.8 }, 0.95)
      .fromTo(".fan img", { opacity: 0, y: 120 }, { opacity: 1, y: 0, duration: 1.3, stagger: 0.12, ease: "expo.out" }, 0.9)
      .fromTo(".tag", { opacity: 0, x: -30 }, { opacity: 1, x: 0, duration: 0.9 }, 1.4);

    /* Leque abre conforme a rolagem */
    gsap.to(".fan img:nth-child(1)", { rotate: -16, xPercent: -8, scrollTrigger: { trigger: ".fan", start: "top 80%", end: "bottom top", scrub: true } });
    gsap.to(".fan img:nth-child(2)", { rotate: 16, xPercent: 8, scrollTrigger: { trigger: ".fan", start: "top 80%", end: "bottom top", scrub: true } });
    gsap.to(".fan img:nth-child(3)", { yPercent: -6, scrollTrigger: { trigger: ".fan", start: "top 80%", end: "bottom top", scrub: true } });

    /* Títulos e textos de seção */
    document.querySelectorAll("[data-text-reveal]").forEach((el) => {
      SplitText.create(el, {
        type: "lines", mask: "lines", autoSplit: true,
        onSplit(self) {
          gsap.set(el, { visibility: "visible" });
          return gsap.from(self.lines, { yPercent: 110, duration: 1, stagger: 0.08, ease, scrollTrigger: { trigger: el, start: "top 88%", once: true } });
        },
      });
    });

    /* Blocos */
    ScrollTrigger.batch("[data-reveal]", {
      start: "top 90%", once: true,
      onEnter: (b) => gsap.to(b, { opacity: 1, y: 0, duration: 0.9, stagger: 0.1, ease: "power3.out", overwrite: true }),
    });

    /* Números dos passos */
    document.querySelectorAll("[data-roller] span").forEach((s) => {
      gsap.from(s, { yPercent: 105, duration: 0.9, ease, scrollTrigger: { trigger: s.closest(".step"), start: "top 85%", once: true } });
    });

    /* Galeria entra em leque */
    gsap.from("#rail figure", { y: 60, opacity: 0, rotate: 3, duration: 1, stagger: 0.06, ease: "power3.out", scrollTrigger: { trigger: "#rail", start: "top 88%", once: true } });

    /* Marca d'água sobe quando o rodapé aparece */
    gsap.from(".footer__mark span", { yPercent: 100, duration: 1, stagger: 0.04, ease: "power3.out", scrollTrigger: { trigger: wrap, start: "top 85%", toggleActions: "play none none reverse" } });

    /* Cenas dos cards: tocam em loop só quando visíveis */
    const scene = (sel, build) => {
      const svg = document.querySelector(`[data-scene="${sel}"]`);
      if (!svg) return;
      const q = gsap.utils.selector(svg);
      const tl = gsap.timeline({ paused: true, repeat: -1, repeatDelay: 0.6 });
      build(tl, q);
      ScrollTrigger.create({ trigger: svg, start: "top bottom", end: "bottom top", onToggle: (s) => (s.isActive ? tl.play() : tl.pause()) });
    };

    scene("flyer", (tl, q) => {
      tl.from(q(".fl"), { y: 40, opacity: 0, rotate: -8, transformOrigin: "50% 100%", duration: 0.8, ease: "back.out(1.6)" })
        .from(q(".fl-band"), { x: -190, duration: 0.6, ease: "power3.out" }, "-=0.3")
        .from(q(".stamp-in"), { scale: 0, rotate: -18, transformOrigin: "50% 50%", duration: 0.5, ease: "back.out(2.4)" }, "-=0.1")
        .from(q(".vs"), { x: 40, opacity: 0, duration: 0.6, ease: "power3.out" }, "-=0.2")
        .from(q(".tA, .tX, .tB"), { y: 14, opacity: 0, duration: 0.4, stagger: 0.12 }, "-=0.3")
        .from(q(".chip1, .chip2"), { y: 12, opacity: 0, duration: 0.4, stagger: 0.12 }, "-=0.1")
        .to({}, { duration: 1.8 })
        .to(q(".fl, .stamp-in, .vs, .chip1, .chip2"), { opacity: 0, y: -10, duration: 0.4, stagger: 0.04 });
    });

    scene("motion", (tl, q) => {
      tl.from(q(".m-stripes"), { x: -140, duration: 0.7, ease: "power3.out" })
        .from(q(".m-logo"), { scale: 0, rotate: -30, transformOrigin: "50% 50%", duration: 0.7, ease: "back.out(2)" }, "-=0.3")
        .fromTo(q(".m-prog"), { scaleX: 0 }, { scaleX: 1, transformOrigin: "0 50%", duration: 2.6, ease: "none" }, 0)
        .fromTo(q(".m-head"), { x: 0 }, { x: 170, duration: 2.6, ease: "none" }, 0)
        .from(q(".tr1, .tr2, .tr3"), { scaleX: 0, transformOrigin: "0 50%", duration: 0.5, stagger: 0.25, ease: "power2.out" }, 0.1)
        .to(q(".m-logo"), { scale: 1.12, duration: 0.25, yoyo: true, repeat: 1, transformOrigin: "50% 50%" }, 1.6)
        .to(q(".m-logo, .m-stripes"), { opacity: 0, duration: 0.3 }, 2.6)
        .set(q(".m-logo, .m-stripes"), { opacity: 1 }, 2.95);
    });

    scene("high", (tl, q) => {
      const path = q(".trail")[0], ball = q(".ball")[0];
      const len = path.getTotalLength();
      const pos = { t: 0 };
      const place = () => { const p = path.getPointAtLength(pos.t * len); gsap.set(ball, { x: p.x, y: p.y }); };
      place();
      tl.set(q(".gol-in"), { scale: 0, transformOrigin: "50% 50%" })
        .fromTo(path, { strokeDashoffset: 0 }, { strokeDashoffset: -60, duration: 1.6, ease: "none" }, 0)
        .fromTo(pos, { t: 0 }, { t: 1, duration: 1.1, ease: "power1.in", onUpdate: place }, 0.2)
        .fromTo(q(".net"), { opacity: 0 }, { opacity: 0.9, duration: 0.12, yoyo: true, repeat: 3 }, 1.3)
        .to(q(".gol-in"), { scale: 1, duration: 0.5, ease: "back.out(2.6)" }, 1.35)
        .fromTo(q(".h-head"), { x: 0 }, { x: 336, duration: 3, ease: "none" }, 0)
        .to({}, { duration: 0.6 })
        .to(q(".gol-in"), { scale: 0, duration: 0.3 });
    });

    root.classList.add("ready");
    if (document.fonts) document.fonts.ready.then(() => ScrollTrigger.refresh());
  }
}
