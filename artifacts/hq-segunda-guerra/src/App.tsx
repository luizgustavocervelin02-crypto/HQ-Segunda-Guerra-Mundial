import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { ChevronLeft, ChevronRight, Minus, Plus } from 'lucide-react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Route, Switch, Router as WouterRouter, useLocation } from 'wouter';
import './index.css';

const queryClient = new QueryClient();

const asset = (name: string) => `${import.meta.env.BASE_URL}assets/${name}`;
const heroImage = asset('ChatGPT_Image_27_de_ago._de_2026,_23_45_57_(1)_1787889125325.webp');
const previewImages = [
  asset('ChatGPT_Image_27_de_ago._de_2026,_23_45_57_(2)_1787889125326.webp'),
  asset('ChatGPT_Image_27_de_ago._de_2026,_23_45_58_(3)_1787889125323.webp'),
  asset('ChatGPT_Image_27_de_ago._de_2026,_23_45_58_(4)_1787889125324.webp'),
  asset('ChatGPT_Image_27_de_ago._de_2026,_23_45_58_(5)_1787889125324.webp'),
  asset('ChatGPT_Image_27_de_ago._de_2026,_23_45_58_(6)_1787889125324.webp'),
  asset('ChatGPT_Image_27_de_ago._de_2026,_23_45_58_(7)_1787889125324.webp'),
].filter(Boolean);
const testimonialImages = [
  asset('img_0136_(1)_1787889132962.webp'),
  asset('img_0136_(2)_1787889132961.webp'),
  asset('img_0136_(3)_1787889132961.webp'),
  asset('img_0136_(4)_1787889132962.webp'),
  asset('img_0136_(5)_1787889132962.webp'),
].filter(Boolean);
const professorImage = asset('Gemini_Generated_Image_27uz3827uz3827uz_1787889139957.webp');
const basicCheckoutUrl = 'https://pay.lowify.com.br/checkout.php?product_id=1SWsRZ';
const completeCheckoutUrl = 'https://pay.lowify.com.br/go.php?offer=6wz9fns';

function useInfiniteRail(length: number, autoplay: boolean) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(length);
  const [slideWidth, setSlideWidth] = useState(0);
  const [dragOffset, setDragOffset] = useState(0);
  const [transition, setTransition] = useState(true);
  const [paused, setPaused] = useState(false);
  const resumeTimer = useRef<number | undefined>(undefined);
  const pointer = useRef({ id: -1, startX: 0, startY: 0, active: false, locked: false });

  const measure = useCallback(() => {
    const viewport = viewportRef.current;
    const slide = viewport?.querySelector<HTMLElement>('.rail-slide');
    if (!viewport || !slide) return;
    const styles = window.getComputedStyle(viewport.querySelector<HTMLElement>('.rail-track') || viewport);
    const gap = Number.parseFloat(styles.columnGap || styles.gap || '0');
    setSlideWidth(slide.getBoundingClientRect().width + gap);
  }, []);

  useEffect(() => {
    measure();
    const observer = new ResizeObserver(measure);
    if (viewportRef.current) observer.observe(viewportRef.current);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [measure]);

  useEffect(() => {
    if (length === 0) return;
    setIndex((current) => current >= length && current < length * 2 ? current : length);
  }, [length]);

  const scheduleResume = useCallback(() => {
    window.clearTimeout(resumeTimer.current);
    resumeTimer.current = window.setTimeout(() => setPaused(false), 4800);
  }, []);

  const pauseForInteraction = useCallback(() => {
    setPaused(true);
    scheduleResume();
  }, [scheduleResume]);

  const goTo = useCallback((nextIndex: number) => {
    setTransition(true);
    setDragOffset(0);
    setIndex(nextIndex);
  }, []);

  useEffect(() => {
    if (!autoplay || paused) return;
    const timer = window.setTimeout(() => goTo(index + 1), 4100);
    return () => window.clearTimeout(timer);
  }, [autoplay, goTo, index, paused]);

  const onTransitionEnd = useCallback(() => {
    if (index < length) {
      setTransition(false);
      setIndex(index + length);
      requestAnimationFrame(() => setTransition(true));
    } else if (index >= length * 2) {
      setTransition(false);
      setIndex(index - length);
      requestAnimationFrame(() => setTransition(true));
    }
  }, [index, length]);

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    pointer.current = { id: event.pointerId, startX: event.clientX, startY: event.clientY, active: false, locked: false };
    pauseForInteraction();
  };
  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const state = pointer.current;
    if (state.id !== event.pointerId) return;
    const dx = event.clientX - state.startX;
    const dy = event.clientY - state.startY;
    if (!state.locked && Math.abs(dx) < 7 && Math.abs(dy) < 7) return;
    if (!state.locked && Math.abs(dy) > Math.abs(dx)) {
      state.locked = true;
      return;
    }
    if (!state.active) {
      state.active = true;
      state.locked = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      setTransition(false);
    }
    setDragOffset(dx);
  };
  const endPointer = (event: ReactPointerEvent<HTMLDivElement>) => {
    const state = pointer.current;
    if (state.id !== event.pointerId) return;
    const dx = event.clientX - state.startX;
    const wasDragging = state.active;
    pointer.current = { id: -1, startX: 0, startY: 0, active: false, locked: false };
    if (wasDragging && Math.abs(dx) > Math.max(40, slideWidth * 0.14)) {
      goTo(index + (dx < 0 ? 1 : -1));
    } else {
      setDragOffset(0);
      setTransition(true);
    }
    scheduleResume();
  };

  return {
    viewportRef, index, slideWidth, dragOffset, transition, goTo, onTransitionEnd,
    onPointerDown, onPointerMove, endPointer, pauseForInteraction, scheduleResume,
    setPaused, items: length,
  };
}

type RailProps = { images: string[]; testimonials?: boolean };

function SwipeRail({ images, testimonials = false }: RailProps) {
  const [validImages, setValidImages] = useState(() => images.filter(Boolean));
  const removeImage = useCallback((src: string) => {
    setValidImages((current) => current.filter((image) => image !== src));
  }, []);
  const rail = useInfiniteRail(validImages.length, !testimonials);
  const clones = validImages.length > 0
    ? [...validImages, ...validImages, ...validImages]
    : [];
  const activeDot = validImages.length > 0
    ? rail.index % validImages.length
    : 0;
  const trackStyle: CSSProperties = {
    transform: rail.slideWidth ? `translate3d(${-(rail.index * rail.slideWidth) + rail.dragOffset}px, 0, 0)` : undefined,
    transition: rail.transition ? 'transform 680ms ease-in-out' : 'none',
  };
  if (validImages.length === 0) return null;
  return (
    <div className={`rail-wrap ${testimonials ? 'testimonial-rail' : 'preview-rail'}`}>
      <div
        className="rail-viewport"
        ref={rail.viewportRef}
        onPointerDown={rail.onPointerDown}
        onPointerMove={rail.onPointerMove}
        onPointerUp={rail.endPointer}
        onPointerCancel={rail.endPointer}
        onMouseEnter={testimonials ? undefined : () => rail.setPaused(true)}
        onMouseLeave={testimonials ? undefined : rail.scheduleResume}
        data-testid={testimonials ? 'carousel-testimonials' : 'carousel-hq'}
        aria-label={testimonials ? 'Carrossel de depoimentos' : 'Carrossel de páginas da HQ'}
      >
        <div className="rail-track" style={trackStyle} onTransitionEnd={rail.onTransitionEnd}>
          {clones.map((image, itemIndex) => (
            <div className={`rail-slide ${testimonials ? 'testimonial-slide' : 'preview-slide'}`} key={`${image}-${itemIndex}`}>
              <img
                src={image}
                alt={testimonials ? `Depoimento ${itemIndex === 0 ? validImages.length : itemIndex > validImages.length ? 1 : itemIndex}` : `Prévia da página ${itemIndex === 0 ? validImages.length : itemIndex > validImages.length ? 1 : itemIndex}`}
                loading="lazy"
                draggable={false}
                onError={(event) => {
                  event.currentTarget.alt = '';
                  event.currentTarget.style.display = 'none';
                  removeImage(image);
                }}
                data-testid={`${testimonials ? 'img-testimonial' : 'img-preview'}-${itemIndex}`}
              />
            </div>
          ))}
        </div>
      </div>
      <button className="rail-arrow rail-arrow-left" type="button" onClick={() => { rail.pauseForInteraction(); rail.goTo(rail.index - 1); }} aria-label={testimonials ? 'Depoimento anterior' : 'Página anterior'} data-testid={testimonials ? 'button-testimonial-previous' : 'button-preview-previous'}>
        <ChevronLeft aria-hidden="true" size={22} />
      </button>
      <button className="rail-arrow rail-arrow-right" type="button" onClick={() => { rail.pauseForInteraction(); rail.goTo(rail.index + 1); }} aria-label={testimonials ? 'Próximo depoimento' : 'Próxima página'} data-testid={testimonials ? 'button-testimonial-next' : 'button-preview-next'}>
        <ChevronRight aria-hidden="true" size={22} />
      </button>
      <div className="rail-controls" aria-label="Indicadores do carrossel">
        {validImages.map((_, dotIndex) => (
          <button
            className={`rail-dot ${dotIndex === activeDot ? 'active' : ''}`}
            type="button"
            key={dotIndex}
            onClick={() => { rail.pauseForInteraction(); rail.goTo(dotIndex + validImages.length); }}
            aria-label={`Ir para ${testimonials ? 'depoimento' : 'página'} ${dotIndex + 1}`}
            aria-current={dotIndex === activeDot ? 'true' : undefined}
            data-testid={`${testimonials ? 'button-testimonial-dot' : 'button-preview-dot'}-${dotIndex}`}
          />
        ))}
      </div>
    </div>
  );
}

const faqs = [
  ['Como recebo o material?', 'Após a confirmação do pagamento, você receberá as instruções para acessar o conteúdo digital no e-mail informado durante a compra.'],
  ['O material é físico ou digital?', 'O material é 100% digital e poderá ser acessado pelo celular, tablet ou computador.'],
  ['Preciso entender de História para acompanhar?', 'Não. O objetivo do material é justamente apresentar os acontecimentos em sequência e facilitar a compreensão através de uma narrativa visual.'],
  ['A HQ fala apenas sobre batalhas?', 'Não. O conteúdo apresenta contexto histórico, alianças, personagens, decisões políticas, principais acontecimentos militares e consequências do conflito.'],
  ['O Brasil aparece no material?', 'Sim. A participação brasileira é abordada no conteúdo e o Plano Completo inclui um material complementar dedicado ao Brasil na Segunda Guerra Mundial.'],
  ['Posso ler pelo celular?', 'Sim. O material pode ser acessado pelo celular, tablet ou computador.'],
  ['Preciso instalar algum programa?', 'Não. As instruções de acesso serão enviadas após a compra.'],
];

function BonusCard({ image, title, description, value }: { image: string; title: string; description: string; value: string }) {
  return (
    <article className="bonus-card" data-testid={`card-bonus-${title.slice(0, 8).toLowerCase()}`}>
      <img src={image} alt={title} loading="lazy" />
      <div className="bonus-card-content">
        <h3>{title}</h3>
        <p>{description}</p>
        <div className="bonus-value"><s>{value}</s><span className="bonus-free">GRÁTIS</span></div>
      </div>
    </article>
  );
}

function SalesPage() {
  const [today] = useState(() => new Intl.DateTimeFormat('pt-BR').format(new Date()));
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  useEffect(() => {
    document.title = 'Segunda Guerra Mundial em Quadrinhos | História Completa Ilustrada';
    const description = 'Acompanhe os principais acontecimentos da Segunda Guerra Mundial em uma narrativa visual ilustrada e organizada em ordem cronológica.';
    const setMeta = (selector: string, attribute: string, value: string) => {
      let meta = document.head.querySelector<HTMLMetaElement>(selector);
      if (!meta) {
        meta = document.createElement('meta');
        meta.setAttribute(attribute, selector.includes('property=') ? selector.split('"')[1] : selector.split('"')[1]);
        document.head.appendChild(meta);
      }
      meta.content = value;
    };
    setMeta('meta[name="description"]', 'name', description);
    setMeta('meta[property="og:title"]', 'property', 'Segunda Guerra Mundial em Quadrinhos | História Completa Ilustrada');
    setMeta('meta[property="og:description"]', 'property', description);
    setMeta('meta[property="og:type"]', 'property', 'website');
  }, []);

  return (
    <main className="page-shell">
      <div className="promo-bar" data-testid="text-offer-date">OFERTA ESPECIAL DE HOJE • {today}</div>

      <section className="hero" aria-labelledby="hero-title">
        <div className="container">
          <h1 id="hero-title"> <span className="accent">A Segunda Guerra Mundial</span> em Quadrinhos com <span className="accent">+250 Páginas Ilustradas</span> Para Entender Como o Mundo Entrou em Guerra e Como Tudo Terminou</h1>
          <p className="hero-copy">Uma HQ digital completa para acompanhar Hitler, Pearl Harbor, Stalingrado, Dia D, Hiroshima e os principais acontecimentos de 1939 a 1945 — tudo explicado em uma narrativa visual fácil de seguir, sem se perder em datas e fatos soltos.</p>
          <img className="hero-product" src={heroImage} alt="A Segunda Guerra Mundial Contada em Quadrinhos" fetchPriority="high" data-testid="img-hero-product" />
          <a className="hero-cta" id="cta-hero" href={completeCheckoutUrl} data-testid="link-cta-hero">QUERO MINHA HQ EM QUADRINHOS ↓</a>
          <p className="microcopy">Acesso digital imediato • Leia no celular, tablet ou computador</p>
        </div>
      </section>

      <section className="section section-white" aria-labelledby="preview-title">
        <div className="container">
          <div className="editorial-rule" aria-hidden="true"><span /></div>
          <h2 className="section-heading" id="preview-title">Veja uma <span className="accent">prévia dos quadrinhos</span> que você vai receber</h2>
          <p className="section-subheading">Veja como batalhas, mapas, personagens e acontecimentos são apresentados de forma visual e cronológica.</p>
          <p className="rail-label">Prévia das páginas internas</p>
          <SwipeRail images={previewImages} />
        </div>
      </section>

      <section className="section section-paper testimonials-section" aria-labelledby="testimonials-title">
        <div className="container">
          <div className="editorial-rule" aria-hidden="true"><span /></div>
          <h2 className="section-heading" id="testimonials-title">O que nossos leitores estão dizendo</h2>
          <p className="section-subheading">Veja a experiência de quem já teve contato com o material.</p>
          <SwipeRail images={testimonialImages} testimonials />
        </div>
      </section>

      <section className="section section-white" aria-labelledby="bonus-title">
        <div className="container">
          <p className="rail-label">BÔNUS EXCLUSIVOS PARA VOCÊ</p>
          <h2 className="section-heading" id="bonus-title">Bônus exclusivos inclusos</h2>
          <p className="section-subheading">Escolha o Plano Completo e leve também estes materiais complementares sem custo adicional.</p>
          <div className="bonus-grid">
            <BonusCard image={asset('ChatGPT_Image_27_de_ago._de_2026,_23_45_58_(8)_1787889125325.webp')} title="Atlas Visual da Segunda Guerra Mundial" description="Mapas organizados para acompanhar invasões, avanços, frentes de batalha e mudanças territoriais durante o conflito." value="DE R$47" />
            <BonusCard image={asset('ChatGPT_Image_27_de_ago._de_2026,_23_45_59_(9)_1787889125325.webp')} title="Linha do Tempo Completa — 1933 a 1945" description="Os principais acontecimentos organizados em sequência para entender como cada decisão levou à próxima." value="DE R$37" />
            <BonusCard image={asset('ChatGPT_Image_27_de_ago._de_2026,_23_45_59_(10)_1787889125325.webp')} title="O Brasil na Segunda Guerra Mundial" description="Entenda a entrada do Brasil no conflito, a FEB e a participação brasileira na campanha da Itália." value="DE R$27" />
          </div>
        </div>
      </section>

      <section className="section section-paper" aria-labelledby="plans-title">
        <div className="container">
          <h2 className="section-heading" id="plans-title">Escolha sua edição e comece a leitura agora mesmo.</h2>
          <p className="section-subheading">Tenha acesso digital e escolha a versão que melhor combina com o que você quer aprender.</p>
          <div className="plans-grid">
            <article className="plan-card" id="checkout-basico" data-testid="card-plan-basic">
              <h3>PLANO BÁSICO</h3>
              <p className="old-price">DE R$19,90</p>
              <div className="price">R$10,00</div>
              <p className="payment-note">pagamento único</p>
              <p className="list-title">O QUE VOCÊ LEVA:</p>
              <ul className="feature-list">
                <li><span className="feature-marker">Incluído</span><span>Versão essencial da Segunda Guerra Mundial em Quadrinhos</span></li>
                <li><span className="feature-marker">Incluído</span><span>Acesso digital</span></li>
                <li><span className="feature-marker">Incluído</span><span>Leitura pelo celular, tablet ou computador</span></li>
              </ul>
              <p className="list-title">O QUE NÃO ESTÁ INCLUSO:</p>
              <ul className="feature-list">
                <li className="not-included"><span className="feature-marker">Não incluso</span><span>Edição completa com +250 páginas</span></li>
                <li className="not-included"><span className="feature-marker">Não incluso</span><span>Atlas Visual</span></li>
                <li className="not-included"><span className="feature-marker">Não incluso</span><span>Linha do Tempo 1933–1945</span></li>
                <li className="not-included"><span className="feature-marker">Não incluso</span><span>O Brasil na Segunda Guerra Mundial</span></li>
              </ul>
               <a className="plan-cta" id="cta-basico" href={basicCheckoutUrl} data-testid="link-cta-basico">QUERO O PLANO BÁSICO</a>
            </article>

            <article className="plan-card complete" id="checkout-completo" data-testid="card-plan-complete">
              <span className="popular-tag">MAIS ESCOLHIDO</span>
              <h3>PLANO COMPLETO</h3>
              <p className="old-price">DE R$47,90</p>
              <div className="price">R$27,90</div>
              <p className="payment-note">pagamento único</p>
              <p className="list-title">VOCÊ RECEBE:</p>
              <ul className="feature-list">
                <li><span className="feature-marker">Incluído</span><span>A Segunda Guerra Mundial em Quadrinhos — Edição Completa</span></li>
                <li><span className="feature-marker">Incluído</span><span>+250 páginas ilustradas</span></li>
                <li><span className="feature-marker">Incluído</span><span>História organizada em sequência</span></li>
                <li><span className="feature-marker">Incluído</span><span>Leitura no celular, tablet ou computador</span></li>
                <li><span className="feature-marker">Incluído</span><span>Acesso digital imediato</span></li>
              </ul>
              <div className="bonus-included">
                <p className="list-title">TODOS OS BÔNUS INCLUSOS</p>
                <ul className="feature-list">
                  <li><span className="feature-marker">Incluído</span><span>Atlas Visual da Segunda Guerra Mundial</span></li>
                  <li><span className="feature-marker">Incluído</span><span>Linha do Tempo Completa — 1933 a 1945</span></li>
                  <li><span className="feature-marker">Incluído</span><span>O Brasil na Segunda Guerra Mundial</span></li>
                </ul>
              </div>
               <a className="plan-cta" id="cta-completo" href={completeCheckoutUrl} data-testid="link-cta-completo">QUERO O PLANO COMPLETO</a>
            </article>
          </div>
        </div>
      </section>

      <section className="section section-white" aria-labelledby="teacher-title">
        <div className="container teacher-layout">
          <img className="teacher-photo" src={professorImage} alt="Prof. Erasto em sala de aula" loading="lazy" data-testid="img-professor" />
          <div className="teacher-copy">
            <h2 id="teacher-title">Conheça o professor que criou este guia</h2>
            <p className="teacher-name">PROF. ERASTO</p>
            <p>Erasto é o professor responsável por transformar um dos períodos mais importantes — e também mais complexos — da História em uma experiência muito mais simples de acompanhar.</p>
            <p>Depois de perceber como datas, batalhas, alianças e personagens acabam sendo apresentados de forma fragmentada, surgiu a ideia de organizar a Segunda Guerra Mundial como uma única narrativa visual, seguindo os acontecimentos em ordem e mostrando como cada decisão levou à próxima.</p>
            <p>O resultado é este guia em quadrinhos: um material criado para quem quer compreender a Segunda Guerra de forma clara, visual e envolvente, sem depender de longas páginas de conteúdo difícil de conectar.</p>
            <ul className="teacher-points">
              <li>HISTÓRIA ORGANIZADA EM ORDEM CRONOLÓGICA</li>
              <li>EXPLICAÇÕES VISUAIS E FÁCEIS DE ACOMPANHAR</li>
              <li>CONTEÚDO PENSADO PARA FACILITAR A COMPREENSÃO</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="section section-paper" aria-labelledby="faq-title">
        <div className="container">
          <h2 className="section-heading" id="faq-title">Perguntas Frequentes</h2>
          <div className="faq-list">
            {faqs.map(([question, answer], faqIndex) => {
              const isOpen = openFaq === faqIndex;
              return (
                <div className="faq-item" key={question}>
                  <button className="faq-question" type="button" onClick={() => setOpenFaq(isOpen ? null : faqIndex)} aria-expanded={isOpen} data-testid={`button-faq-${faqIndex}`}>
                    <span>{question}</span>{isOpen ? <Minus className="faq-icon" aria-hidden="true" size={22} /> : <Plus className="faq-icon" aria-hidden="true" size={22} />}
                  </button>
                  {isOpen && <div className="faq-answer" role="region" data-testid={`text-faq-answer-${faqIndex}`}>{answer}</div>}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="final-section" aria-labelledby="final-title">
        <div className="container">
          <h2 id="final-title">Veja a Segunda Guerra Mundial como uma única história.</h2>
          <p>Acompanhe os acontecimentos na ordem certa e descubra como decisões, batalhas e personagens se conectaram entre 1939 e 1945.</p>
           <a className="final-cta" id="cta-final" href={completeCheckoutUrl} data-testid="link-cta-final">QUERO ACESSAR A HQ COMPLETA</a>
        </div>
      </section>

      <footer className="site-footer" id="footer">
        <div>© 2026 Segunda Guerra Mundial em Quadrinhos. Todos os direitos reservados.</div>
        <nav className="footer-links" aria-label="Links do rodapé">
          <a href="#footer" data-testid="link-terms">Termos de Uso</a>
          <a href="#footer" data-testid="link-privacy">Política de Privacidade</a>
          <a href="#footer" data-testid="link-contact">Contato</a>
        </nav>
      </footer>
    </main>
  );
}

function Router() {
  return (
    <RoutedErrorBoundary>
      <Switch>
        <Route path="/" component={SalesPage} />
        <Route component={NotFound} />
      </Switch>
    </RoutedErrorBoundary>
  );
}

function RoutedErrorBoundary({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;