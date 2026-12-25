import type { ReactNode } from 'react'

import type { Step } from '@/animations/assembly'
import type { Timing, Topic } from '@/lib/letter'

export type Locale = 'pt' | 'en'

export interface Fact {
  label: string
  value: string
}

export interface Translation {
  sections: {
    hero: string
    about: string
    work: string
    experience: string
    craft: string
    contact: string
    /** Accessible name of the section rail. */
    rail: string
  }
  header: {
    menu: string
    close: string
    openMenu: string
    closeMenu: string
    backHome: string
    themeToLight: string
    themeToDark: string
    ask: string
    openAsk: string
  }
  hero: {
    portfolio: string
    available: string
    intro: string
    tagline: string
    scrollLine1: string
    scrollLine2: string
  }
  about: {
    label: string
    statement: (age: number) => ReactNode
    p1: (repoCount: number) => string
    p2: string
    figcaption: string
    portraitAlt: string
    replayPortrait: string
    facts: (repoCount: number) => Fact[]
  }
  work: {
    label: string
    title: string
    hint: string
    viewOnGithub: string
    watchDemo: string
    github: string
    liveSite: string
    visitSite: string
    demoBadge: string
    others: (count: number) => string
    archive: string
    modal: {
      dialogLabel: string
      close: string
      play: string
      pause: string
      mute: string
      unmute: string
      fullscreen: string
      exitFullscreen: string
      previous: string
      next: string
      seek: string
      reelLabel: string
      shortcuts: string
      error: string
      retry: string
    }
  }
  experience: {
    label: string
    title: string
    role: string
    company: string
    period: string
    lead: ReactNode
    scopeLabel: string
    stackLabel: string
    sectorLabel: string
    hint: string
    downloadCv: string
    current: string
    moreSector: string
    moreTitle: string
    moreSubtitle: string
    moreText: string
  }
  craft: {
    label: string
    statement: ReactNode
    /** Names the row of products for a screen reader. */
    products: string
    /** Who acts, and what they do. */
    steps: Record<Step, [who: string, does: string]>
    hint: string
    /** What happens with that step switched off. */
    without: Record<Step, string>
    categories: { frontend: string; backend: string; data: string; ops: string }
  }
  contact: {
    label: string
    /** Three lines; the middle one is rewritten by the subject chosen. */
    title: { opening: string; something: string; lasting: string }
    blurb: string
    askCta: string
    /** `chip` is the choice, `title` its line in the title, `line` in the letter. */
    what: { legend: string; options: Record<Topic, { chip: string; title: string; line: string }> }
    when: { legend: string; options: Record<Timing, { chip: string; line: string }> }
    letter: {
      subject: string
      greeting: string
      blank: string
      note: string
      speak: string
      stop: string
      listening: string
      transcribed: string
      denied: string
      reply: string
      sign: string
      send: string
      ownMail: string
      missing: string
      sent: string
      sentTo: (email: string) => string
      again: string
    }
    /** Shared with the dossier's message card. */
    form: { name: string; email: string; message: string; sending: string; error: string }
  }
  blog: {
    /** Label used in the header link and the menu overlay. */
    nav: string
    label: string
    title: string
    lead: string
    filters: {
      all: string
      allTags: string
      language: string
      clear: string
      results: (count: number) => string
    }
    readingTime: (minutes: number) => string
    empty: string
    loading: string
    error: string
    retry: string
    featured: string
    unlistedNotice: string
    /** Ordinal of an entry in the journal, e.g. "Nº 012". */
    entry: (number: string) => string
    readEntry: string
    rss: string
    /** Labels of the masthead figures, all derived from the published list. */
    stats: {
      entries: string
      topics: string
      reading: string
      updated: string
      minutes: (minutes: number) => string
    }
    /** Reading marks on the index, kept on the reader's own device. */
    read: string
    inProgress: (percent: number) => string
    post: {
      back: string
      toc: string
      remaining: (minutes: number) => string
      finished: string
      updated: (date: string) => string
      share: string
      copyLink: string
      copied: string
      askDossier: string
      readAlso: string
      translationAvailable: string
      notFound: string
      notFoundBody: string
      backToIndex: string
      resume: (percent: number) => string
      resumeAction: string
      neighbors: string
      previous: string
      next: string
      /** The toolbar that appears over a selected passage. */
      quote: { toolbar: string; link: string; text: string; copied: string }
      /** Agent-ready copy/export actions in the post masthead. */
      agentExport: {
        label: string
        copyPrompt: string
        copiedPrompt: string
        copyMarkdown: string
        copiedMarkdown: string
        downloadMd: string
      }
    }
    /**
     * Labels printed inside the article body. They follow the language the
     * post was written in, not the interface language.
     */
    body: {
      copy: string
      copied: string
      code: string
      takeaways: string
      note: (number: string) => string
      notes: string
      step: (current: number, total: number) => string
      lines: (spec: string) => string
      sectionLink: string
      callout: { info: string; tip: string; warn: string; danger: string }
    }
  }
  agent: {
    nav: string
    pageTitle: string
    pageHeading: ReactNode
    pageSubtitle: string
    drawerHeading: string
    newChat: string
    expandFull: string
    assistantTurnLabel: string
    stoppedNotice: string
    copyAnswer: string
    copiedAnswer: string
    shareLink: string
    copiedLink: string
    followupsLabel: string
    queue: {
      heading: (count: number) => string
      addHint: string
      sendNow: string
      remove: string
      clearAll: string
    }
    lenses: {
      label: string
      recruiter: string
      recruiterHint: string
      engineer: string
      engineerHint: string
      client: string
      clientHint: string
    }
    input: {
      ariaLabel: string
      placeholder: string
      fitPlaceholder: string
      commandsLabel: string
      slashToggle: string
      attachFile: string
      removeCommand: string
      kbdMove: string
      kbdPick: string
      kbdClose: string
      send: string
      stop: string
    }
    voice: {
      start: string
      listening: string
      discard: string
      unsupported: string
    }
    tools: {
      running: (count: number) => string
      summary: (count: number, totalMs: number, evidenceCount: number) => string
      viewJson: string
      hideJson: string
    }
    citations: {
      sourcesLabel: string
      openSource: string
    }
    fit: {
      heading: string
      verifiedShort: string
      gapsShort: string
      copyBrief: string
      copiedBrief: string
      downloadBrief: string
      printPdf: string
      shareLink: string
      copiedLink: string
      verifiedLabel: string
      gapsLabel: string
      noMatches: string
      noGaps: string
      adjacentPrefix: string
      academicOnly: string
    }
    terrain: {
      title: string
      viewToggleLabel: string
      flat: string
      terrain: string
      less: string
      more: string
      dragHint: string
      latestRelease: string
      activeDays: (days: number) => string
      streak: (days: number) => string
      windowSummary: (total: number, weeks: number) => string
      dayReadout: (count: number, dayLabel: string) => string
      canvasAria: (total: number, weeks: number) => string
    }
    approval: {
      defaultSubject: string
      toLabel: string
      subjectLabel: string
      inboxTag: string
      confirmSend: string
      undo: string
      cancel: string
      dismissed: string
      sentSuccess: string
      sentReceipt: (name: string) => string
      fillRequired: string
      sendError: string
      offlineFallback: string
      openedMailto: string
      namePlaceholder: string
      emailPlaceholder: string
      downloadPt: string
      downloadEn: string
    }
    meter: {
      ariaLabel: (total: number) => string
      sourcesUnit: string
      popoverTitle: string
      projects: string
      clients: string
      stack: string
      notes: string
      posts: string
      sections: string
      turns: string
      runtimeLabel: string
      verifiedStatus: string
      liveCms: string
      staticSeed: string
      modeLabel: string
      modeAuto: string
      modeLocal: string
      edgeReady: (model: string) => string
      edgeStandby: string
      rateLimitNote: string
    }
  }
  marquee: string[]
  cursor: { view: string; drag: string; play: string }
  shortLinks: {
    heading: string
    hint: string
    presetsLabel: string
    presets: {
      linkedin: string
      cv: string
      github: string
      ig: string
      wpp: string
      email: string
    }
    fields: {
      slug: string
      slugHint: string
      slugUpdateHint: string
      slugError: string
      target: string
      targetStaticGroup: string
      targetPostsGroup: string
      targetError: string
      utmSource: string
      utmSourceHint: string
      utmSourceError: string
      utmMedium: string
      utmMediumHint: string
      utmMediumError: string
      utmCampaign: string
      utmCampaignHint: string
      utmCampaignError: string
    }
    targets: {
      home: string
      blogPt: string
      blogEn: string
      askPt: string
      askEn: string
      about: string
      contact: string
      kitPt: string
      kitEn: string
    }
    preview: {
      shortLabel: string
      longLabel: string
      createAction: string
      updateAction: string
      copyShort: string
      copyLong: string
      testLink: string
      demoBanner: string
    }
    list: {
      heading: string
      count: (count: number) => string
      loading: string
      emptyTitle: string
      emptyBody: string
      destinationCol: string
      utmCol: string
      actionsCol: string
      copyAction: string
      testAction: string
      editAction: string
      deleteAction: string
      deleteTitle: (slug: string) => string
      deleteDescription: (slug: string) => string
      deleteConfirm: string
      savedCreated: (slug: string) => string
      savedUpdated: (slug: string) => string
      saveError: string
      deletedSuccess: (slug: string) => string
      deleteError: string
      loadError: string
    }
  }
}

export const translations: Record<Locale, Translation> = {
  pt: {
    sections: {
      hero: 'Início',
      about: 'Sobre',
      work: 'Projetos',
      experience: 'Carreira',
      craft: 'Stack',
      contact: 'Contato',
      rail: 'Seções',
    },
    header: {
      menu: 'MENU',
      close: 'FECHAR',
      openMenu: 'Abrir menu',
      closeMenu: 'Fechar menu',
      backHome: 'Voltar ao início',
      themeToLight: 'Mudar para o tema claro',
      themeToDark: 'Mudar para o tema escuro',
      ask: 'Dossiê',
      openAsk: 'Abrir dossiê interativo (Ctrl+K)',
    },
    hero: {
      portfolio: 'Portfólio',
      available: 'Disponível para projetos',
      intro:
        'Engenheiro de software construindo aplicações full-stack, sistemas locais e IA aplicada',
      tagline:
        'TypeScript · Rust · IA aplicada — e a disciplina de transformar problemas reais em produto sólido.',
      scrollLine1: 'Role para',
      scrollLine2: 'explorar',
    },
    about: {
      label: 'Sobre',
      statement: (age) => (
        <>
          Engenheiro de software de <em className="text-ember">{age} anos</em>,
          focado em transformar problemas reais em software <em>sólido</em>{' '}
          — de sistemas nativos em Rust a aplicações full-stack e IA aplicada em produção.
        </>
      ),
      p1: (repoCount) =>
        `Do primeiro projeto em HTML puro ao trabalho diário entre TypeScript, Rust, Azure DevOps e IA aplicada, o método continua o mesmo: aprender construindo. Hoje são ${repoCount}+ repositórios públicos de ferramentas nativas, servidores MCP, pipelines RAG e produtos reais.`,
      p2: 'Utilizo IA de forma deliberada como multiplicador de engenharia — sempre ancorado em fundamentos e boas práticas de mercado — com facilidade para alinhar diretamente com clientes e levar soluções do entendimento do problema até produção.',
      figcaption: 'fig. 01 — o autor',
      portraitAlt: 'Retrato de Marcus Boni',
      replayPortrait: 'Reanimar retrato em ASCII',
      facts: (repoCount) => [
        { label: 'Base', value: 'Espírito Santo, BR' },
        { label: 'Foco', value: 'Software & IA' },
        { label: 'Repositórios', value: `${repoCount}+` },
        { label: 'Status', value: 'Construindo' },
      ],
    },
    work: {
      label: 'Projetos selecionados',
      title: 'Trabalho',
      hint: 'Role — a página anda para o lado',
      viewOnGithub: 'Ver no GitHub',
      watchDemo: 'Assistir demo',
      github: 'GitHub',
      liveSite: 'Site',
      visitSite: 'Visitar site',
      demoBadge: 'Demo',
      others: (count) => `+ ${count} outros experimentos`,
      archive: 'Arquivo completo →',
      modal: {
        dialogLabel: 'Demonstração em vídeo',
        close: 'Fechar',
        play: 'Reproduzir',
        pause: 'Pausar',
        mute: 'Silenciar',
        unmute: 'Ativar som',
        fullscreen: 'Tela cheia',
        exitFullscreen: 'Sair da tela cheia',
        previous: 'Demo anterior',
        next: 'Próxima demo',
        seek: 'Progresso do vídeo',
        reelLabel: 'Demos disponíveis',
        shortcuts: 'Espaço pausar · M som · F tela cheia · Esc fechar',
        error: 'Não foi possível carregar o vídeo agora.',
        retry: 'Tentar novamente',
      },
    },
    experience: {
      label: 'Experiência profissional',
      title: 'Trajetória',
      role: 'Desenvolvedor de Software',
      company: 'Optsolv',
      period: 'Jun 2024 — Presente',
      lead: (
        <>
          Construo aplicações corporativas de ponta a ponta — unindo engenharia
          sólida ao alinhamento direto com clientes do discovery ao{' '}
          <em className="text-ember">deploy</em> em produção — em saúde,
          indústria, logística, meio ambiente e mercado imobiliário.
        </>
      ),
      scopeLabel: 'Escopo',
      stackLabel: 'Stack',
      sectorLabel: 'Setor',
      hint: 'Role — um capítulo por vez',
      downloadCv: 'Baixar CV',
      current: 'Atual',
      moreSector: 'Em andamento',
      moreTitle: 'E muito mais',
      moreSubtitle: 'em construção · evolução · organização',
      moreText:
        'A trajetória continua — novos produtos, experimentos e clientes em desenvolvimento constante. Isto é só o começo.',
    },
    craft: {
      label: 'Ferramentas do ofício',
      statement: (
        <>
          Com IA, <br />
          <em className="text-ember">sem atalho.</em>
        </>
      ),
      products: 'Produtos',
      steps: {
        plan: ['Eu', 'decido'],
        ai: ['A IA', 'escreve'],
        test: ['O teste', 'prova'],
        review: ['A IA', 'revisa'],
        sign: ['Eu', 'assino'],
      },
      hint: 'Desligue uma etapa.',
      without: {
        plan: 'Sem decisão, a IA constrói a coisa errada.',
        ai: 'Sem IA, seria peça por peça.',
        test: 'Sem teste, o defeito passa.',
        review: 'Sem revisão, nada se alinha.',
        sign: 'Sem assinatura, não vai ao ar.',
      },
      categories: {
        frontend: 'Interfaces',
        backend: 'Serviços & APIs',
        data: 'Dados',
        ops: 'Infraestrutura',
      },
    },
    contact: {
      label: 'Próximo capítulo',
      title: { opening: 'Vamos construir', something: 'algo', lasting: 'que dure' },
      blurb: 'Toque no que combina com você e a carta se escreve. Só falta dizer para onde respondo.',
      askCta: 'Tem uma vaga? Veja se combina comigo',
      what: {
        legend: 'Sobre o que é?',
        options: {
          ai: { chip: 'Produto com IA', title: 'um produto com IA', line: 'Quero construir um produto com IA e gostaria da sua ajuda.' },
          agent: { chip: 'Agente de IA', title: 'um agente de IA', line: 'Quero colocar um agente de IA para trabalhar com o meu time.' },
          web: { chip: 'Sistema web', title: 'um sistema web', line: 'Preciso de um sistema web feito sob medida.' },
          integration: { chip: 'Integração', title: 'uma integração', line: 'Preciso integrar sistemas que hoje não conversam.' },
          job: { chip: 'Vaga no meu time', title: 'um time', line: 'Tenho uma vaga no meu time e queria conversar sobre ela.' },
          talk: { chip: 'Só conversar', title: 'uma conversa', line: 'Queria trocar uma ideia sobre tecnologia.' },
        },
      },
      when: {
        legend: 'Para quando?',
        options: {
          now: { chip: 'Agora', line: 'Podemos começar já.' },
          months: { chip: 'Próximos meses', line: 'A ideia é para os próximos meses.' },
          open: { chip: 'Sem data', line: 'Ainda não há uma data.' },
        },
      },
      letter: {
        subject: 'Carta para Marcus',
        greeting: 'Oi, Marcus.',
        blank: 'Escolha um assunto e esta parte se escreve.',
        note: 'Quer contar mais? Escreva ou fale.',
        speak: 'Ditar por voz',
        stop: 'Parar de ouvir',
        listening: 'Pode falar…',
        transcribed: 'Ouvindo. Seu navegador transcreve, e só o texto é enviado.',
        denied: 'Não consegui usar o microfone. Dá para escrever aqui.',
        reply: 'Respondo em (seu e-mail)',
        sign: 'Assinado',
        send: 'Enviar carta',
        ownMail: 'Enviar pelo meu e-mail',
        missing: 'Escolha um assunto ou escreva uma linha.',
        sent: 'Enviada',
        sentTo: (email) => `Carta enviada. Respondo em ${email}.`,
        again: 'Escrever outra',
      },
      form: {
        name: 'Nome',
        email: 'E-mail',
        message: 'Mensagem',
        sending: 'Enviando…',
        error: 'A carta não saiu. Tente de novo em alguns segundos ou envie pelo seu e-mail.',
      },
    },
    blog: {
      nav: 'Diário',
      label: 'Diário técnico',
      title: 'Notas de campo',
      lead: 'Estudos, bastidores de projeto e o que anda me tirando o sono no mercado — escrito para eu entender, publicado para você usar.',
      filters: {
        all: 'Tudo',
        allTags: 'Todos os temas',
        language: 'Idioma',
        clear: 'Limpar filtros',
        results: (count) =>
          count === 1 ? '1 registro' : `${count} registros`,
      },
      readingTime: (minutes) => `${minutes} min de leitura`,
      empty: 'Ainda não há nada publicado por aqui. Volte em breve.',
      loading: 'Carregando registros…',
      error: 'Não foi possível carregar os registros.',
      retry: 'Tentar novamente',
      featured: 'Em destaque',
      unlistedNotice:
        'Este registro não está listado publicamente — você chegou por link direto.',
      entry: (number) => `Nº ${number}`,
      readEntry: 'Ler registro',
      rss: 'Assinar por RSS',
      stats: {
        entries: 'Registros',
        topics: 'Temas',
        reading: 'Leitura',
        updated: 'Atualizado',
        minutes: (minutes) => `${minutes} min`,
      },
      read: 'Lido',
      inProgress: (percent) => `${percent}% lido`,
      body: {
        copy: 'Copiar',
        copied: 'Copiado',
        code: 'Bloco de código',
        takeaways: 'Em resumo',
        note: (number) => `Nota ${number}`,
        notes: 'Notas',
        step: (current, total) => `Passo ${current} de ${total}`,
        lines: (spec) => (/[-,]/.test(spec) ? `Linhas ${spec}` : `Linha ${spec}`),
        sectionLink: 'Copiar link desta seção',
        callout: { info: 'Nota', tip: 'Dica', warn: 'Atenção', danger: 'Cuidado' },
      },
      post: {
        back: 'Voltar ao diário',
        toc: 'Neste registro',
        resume: (percent) => `Você parou em ${percent}% deste registro.`,
        resumeAction: 'Continuar de onde parei',
        neighbors: 'Registros vizinhos',
        previous: 'Registro anterior',
        next: 'Próximo registro',
        quote: {
          toolbar: 'Compartilhar trecho',
          link: 'Copiar link',
          text: 'Copiar citação',
          copied: 'Copiado',
        },
        remaining: (minutes) =>
          minutes <= 1 ? 'Menos de 1 min restante' : `${minutes} min restantes`,
        finished: 'Leitura concluída',
        updated: (date) => `Atualizado em ${date}`,
        share: 'Compartilhar',
        copyLink: 'Copiar link',
        copied: 'Link copiado',
        askDossier: 'Perguntar no Dossiê',
        readAlso: 'Leia também',
        translationAvailable: 'Read in English',
        notFound: 'Registro não encontrado',
        notFoundBody:
          'Este link pode ter mudado de endereço ou o registro ainda não foi publicado.',
        backToIndex: 'Ver todos os registros',
        agentExport: {
          label: 'Para agentes / Markdown',
          copyPrompt: 'Copiar resumo p/ agente',
          copiedPrompt: 'Resumo copiado',
          copyMarkdown: 'Copiar Markdown',
          copiedMarkdown: 'Markdown copiado',
          downloadMd: 'Exportar .md',
        },
      },
    },
    agent: {
      nav: 'Dossiê',
      pageTitle: 'Consulte o dossiê',
      pageHeading: (
        <>
          O que você quer saber sobre o{' '}
          <em className="font-display-italic pl-[0.02em] pr-[0.09em] text-ember">Marcus</em>?
        </>
      ),
      pageSubtitle:
        'Respostas ancoradas em projetos e entregas reais — ou cole uma vaga para mapear evidências.',
      drawerHeading: 'Dossiê interativo',
      newChat: 'Nova conversa',
      expandFull: 'Tela cheia',
      assistantTurnLabel: 'Resposta do dossiê',
      stoppedNotice: 'Resposta interrompida.',
      copyAnswer: 'Copiar',
      copiedAnswer: 'Copiado',
      shareLink: 'Copiar link',
      copiedLink: 'Link copiado',
      followupsLabel: 'Próximas perguntas',
      queue: {
        heading: (count) => (count === 1 ? '1 na fila' : `${count} na fila`),
        addHint: 'Enter para enfileirar enquanto responde…',
        sendNow: 'Enviar agora',
        remove: 'Remover da fila',
        clearAll: 'Limpar fila',
      },
      lenses: {
        label: 'Lente',
        recruiter: 'Recrutador',
        recruiterHint: 'Fit de vaga, entregas e disponibilidade',
        engineer: 'Técnico',
        engineerHint: 'Arquitetura, stack e decisões de código',
        client: 'Cliente',
        clientHint: 'Discovery, escopo e entrega em produção',
      },
      input: {
        ariaLabel: 'Perguntar ao dossiê do Marcus',
        placeholder: 'Pergunte algo, digite / ou cole uma vaga…',
        fitPlaceholder: 'Cole a descrição da vaga ou arraste um arquivo .txt/.md…',
        commandsLabel: 'Comandos',
        slashToggle: 'Comandos /',
        attachFile: 'Anexar descrição de vaga (.txt / .md)',
        removeCommand: 'Remover comando',
        kbdMove: 'navegar',
        kbdPick: 'selecionar',
        kbdClose: 'fechar',
        send: 'Enviar',
        stop: 'Parar',
      },
      voice: {
        start: 'Falar pergunta por voz',
        listening: 'Ouvindo… fale sua pergunta',
        discard: 'Cancelar',
        unsupported: 'Reconhecimento de voz indisponível neste navegador.',
      },
      tools: {
        running: (count) =>
          count === 1 ? 'Consultando 1 fonte…' : `Consultando ${count} fontes…`,
        summary: (count, totalMs, evidenceCount) =>
          `${count} ${count === 1 ? 'tool' : 'tools'} · ${totalMs}ms · ${evidenceCount} ${evidenceCount === 1 ? 'fonte' : 'fontes'}`,
        viewJson: 'JSON',
        hideJson: 'Fechar',
      },
      citations: {
        sourcesLabel: 'Fontes',
        openSource: 'Abrir fonte',
      },
      fit: {
        heading: 'Aderência por evidências',
        verifiedShort: 'comprovados',
        gapsShort: 'fora do dossiê',
        copyBrief: 'Copiar .md',
        copiedBrief: 'Copiado',
        downloadBrief: 'Baixar .md',
        printPdf: 'PDF',
        shareLink: 'Copiar link',
        copiedLink: 'Link copiado',
        verifiedLabel: 'Evidências reais',
        gapsLabel: 'Não registrado no dossiê',
        noMatches:
          'Nenhuma tecnologia específica reconhecida — inclua o stack ou responsabilidades da vaga.',
        noGaps:
          'Nenhuma tecnologia fora do stack público foi detectada no texto.',
        adjacentPrefix: 'Adjacente',
        academicOnly: 'Só em trabalho acadêmico',
      },
      terrain: {
        title: 'Terreno de atividade no GitHub',
        viewToggleLabel: 'Visualização do mapa de contribuições',
        flat: 'Plano',
        terrain: 'Terreno',
        less: 'Menos',
        more: 'Mais',
        dragHint: 'Arraste para girar · setas para navegar',
        latestRelease: 'Última release',
        activeDays: (days) => `${days} dias ativos`,
        streak: (days) => `sequência máx. ${days}d`,
        windowSummary: (total, weeks) =>
          `${total.toLocaleString('pt-BR')} contribuições nas últimas ${weeks} semanas`,
        dayReadout: (count, dayLabel) =>
          `${count} ${count === 1 ? 'contribuição' : 'contribuições'} em ${dayLabel}`,
        canvasAria: (total, weeks) =>
          `Mapa 3D de atividade no GitHub: ${total.toLocaleString('pt-BR')} contribuições em ${weeks} semanas. Use as setas para navegar cada dia.`,
      },
      approval: {
        defaultSubject: 'Contato via dossiê',
        toLabel: 'Para',
        subjectLabel: 'Assunto',
        inboxTag: 'Inbox direto do Marcus',
        confirmSend: 'Enviar',
        undo: 'Desfazer',
        cancel: 'Descartar',
        dismissed: 'Rascunho descartado.',
        sentSuccess: 'Mensagem entregue na caixa de entrada do Marcus.',
        sentReceipt: (name) => `Enviado para ${name} · agora mesmo`,
        fillRequired: 'Preencha nome, e-mail válido e mensagem antes de enviar.',
        sendError: 'Não foi possível enviar agora — tente novamente.',
        offlineFallback: 'Inbox offline no momento — tente por e-mail.',
        openedMailto: 'Cliente de e-mail aberto com o rascunho.',
        namePlaceholder: 'Seu nome',
        emailPlaceholder: 'voce@empresa.com',
        downloadPt: 'CV (PT-BR)',
        downloadEn: 'Resume (EN)',
      },
      meter: {
        ariaLabel: (total) => `${total} fontes indexadas. Ver detalhamento`,
        sourcesUnit: 'fontes',
        popoverTitle: 'Base indexada',
        projects: 'Projetos públicos',
        clients: 'Entregas em clientes',
        stack: 'Tecnologias',
        notes: 'Notas do dossiê',
        posts: 'Registros do Diário',
        sections: 'Seções do Diário',
        turns: 'Turnos na sessão',
        runtimeLabel: 'Local · determinístico',
        verifiedStatus: 'Dossiê verificado',
        liveCms: 'CMS ao vivo',
        staticSeed: 'Base estática',
        modeLabel: 'Motor',
        modeAuto: 'Híbrido',
        modeLocal: 'Local',
        edgeReady: (model) => `Edge LLM · ${model}`,
        edgeStandby: 'Local · Edge pronto p/ chave',
        rateLimitNote: 'Limite de taxa da Edge atingido — respondido pelo motor local determinístico.',
      },
    },
    marquee: ['Construir', 'Aprender', 'Iterar', 'Repetir'],
    cursor: { view: 'VER', drag: 'ARRASTE', play: 'ASSISTIR' },
    shortLinks: {
      heading: 'Links curtos (/r/:slug) & UTM',
      hint: 'Crie links próprios no domínio para currículo, LinkedIn, bio e WhatsApp. O redirecionamento aplica os UTMs na borda e o navegador limpa os parâmetros da barra de endereço automaticamente.',
      presetsLabel: 'Atalhos de portfólio',
      presets: {
        linkedin: 'LinkedIn (/r/linkedin)',
        cv: 'Currículo PDF (/r/cv)',
        github: 'GitHub README (/r/github)',
        ig: 'Instagram Bio (/r/ig)',
        wpp: 'WhatsApp (/r/wpp)',
        email: 'Assinatura E-mail (/r/email)',
      },
      fields: {
        slug: 'Slug curto',
        slugHint: '2–32 caracteres: letras minúsculas, números e hífen.',
        slugUpdateHint: 'Slug já existe — salvar atualiza o destino e os UTMs.',
        slugError: 'Use de 2 a 32 caracteres com letras minúsculas, números ou hífen.',
        target: 'Página de destino',
        targetStaticGroup: 'Páginas do portfólio',
        targetPostsGroup: 'Artigos do Diário',
        targetError: 'Escolha uma rota interna permitida do portfólio.',
        utmSource: 'utm_source',
        utmSourceHint: 'Ex.: linkedin, cv, github, whatsapp',
        utmSourceError: 'Informe a origem (utm_source).',
        utmMedium: 'utm_medium',
        utmMediumHint: 'Ex.: profile, pdf, readme, bio, share',
        utmMediumError: 'Informe o meio (utm_medium).',
        utmCampaign: 'utm_campaign',
        utmCampaignHint: 'Opcional (ex.: portfolio, curriculo, vaga-rust)',
        utmCampaignError: 'Máximo de 80 caracteres.',
      },
      targets: {
        home: '/ (Página inicial)',
        blogPt: '/blog (Diário PT)',
        blogEn: '/en/blog (Journal EN)',
        askPt: '/ask (Dossiê IA PT)',
        askEn: '/en/ask (AI Dossier EN)',
        about: '/about (Sobre)',
        contact: '/contact (Contato)',
        kitPt: '/kit/front-end (Kit PT)',
        kitEn: '/en/kit/front-end (Kit EN)',
      },
      preview: {
        shortLabel: 'Link curto no domínio',
        longLabel: 'Link UTM longo (opção secundária)',
        createAction: 'Criar link curto',
        updateAction: 'Atualizar link curto',
        copyShort: 'Copiar curto',
        copyLong: 'Copiar UTM longo',
        testLink: 'Testar ↗',
        demoBanner: 'Modo demonstração — sem Firebase configurado, os links criados aqui ficam apenas nesta aba.',
      },
      list: {
        heading: 'Links curtos ativos',
        count: (count) => (count === 1 ? '1 link ativo' : `${count} links ativos`),
        loading: 'Carregando links curtos…',
        emptyTitle: 'Nenhum link curto salvo ainda',
        emptyBody: 'Escolha um atalho acima (como /r/linkedin ou /r/cv) e salve para ativar o redirecionamento imediato na borda.',
        destinationCol: 'Destino',
        utmCol: 'Atribuição UTM',
        actionsCol: 'Ações',
        copyAction: 'Copiar',
        testAction: 'Testar ↗',
        editAction: 'Editar',
        deleteAction: 'Excluir',
        deleteTitle: (slug) => `Excluir /r/${slug}?`,
        deleteDescription: (slug) =>
          `O endereço /r/${slug} deixará de aplicar os UTMs e passará a redirecionar para a página inicial (/).`,
        deleteConfirm: 'Excluir link',
        savedCreated: (slug) => `Link /r/${slug} criado e pronto para uso.`,
        savedUpdated: (slug) => `Link /r/${slug} atualizado.`,
        saveError: 'Não foi possível salvar o link curto no Firestore.',
        deletedSuccess: (slug) => `Link /r/${slug} excluído.`,
        deleteError: 'Não foi possível excluir o link curto.',
        loadError: 'Não foi possível carregar os links curtos do Firestore.',
      },
    },
  },

  en: {
    sections: {
      hero: 'Home',
      about: 'About',
      work: 'Work',
      experience: 'Career',
      craft: 'Stack',
      contact: 'Contact',
      rail: 'Sections',
    },
    header: {
      menu: 'MENU',
      close: 'CLOSE',
      openMenu: 'Open menu',
      closeMenu: 'Close menu',
      backHome: 'Back to top',
      themeToLight: 'Switch to the light theme',
      themeToDark: 'Switch to the dark theme',
      ask: 'Ask',
      openAsk: 'Open interactive dossier (Ctrl+K)',
    },
    hero: {
      portfolio: 'Portfolio',
      available: 'Open to projects',
      intro:
        'Software engineer building full-stack applications, native systems and applied AI',
      tagline:
        'TypeScript · Rust · Applied AI — and the discipline of turning real problems into resilient products.',
      scrollLine1: 'Scroll to',
      scrollLine2: 'explore',
    },
    about: {
      label: 'About',
      statement: (age) => (
        <>
          A <em className="text-ember">{age}-year-old</em> Brazilian software
          engineer focused on turning real problems into <em>resilient</em>{' '}
          software — from native Rust tools to full-stack apps and applied AI in
          production.
        </>
      ),
      p1: (repoCount) =>
        `From a first plain-HTML project to daily work spanning TypeScript, Rust, Azure DevOps and applied AI, the method stays the same: learn by building. Today that adds up to ${repoCount}+ public repositories of native tools, MCP servers, RAG pipelines and shipped products.`,
      p2: 'I use AI deliberately as an engineering multiplier — always grounded in fundamentals and industry best practices — while staying comfortable working directly with clients from discovery through production deployment.',
      figcaption: 'fig. 01 — the author',
      portraitAlt: 'Portrait of Marcus Boni',
      replayPortrait: 'Replay ASCII portrait',
      facts: (repoCount) => [
        { label: 'Based in', value: 'Espírito Santo, BR' },
        { label: 'Focus', value: 'Software & AI' },
        { label: 'Repositories', value: `${repoCount}+` },
        { label: 'Status', value: 'Building' },
      ],
    },
    work: {
      label: 'Selected work',
      title: 'Work',
      hint: 'Scroll — the page moves sideways',
      viewOnGithub: 'View on GitHub',
      watchDemo: 'Watch demo',
      github: 'GitHub',
      liveSite: 'Live site',
      visitSite: 'Visit site',
      demoBadge: 'Demo',
      others: (count) => `+ ${count} other experiments`,
      archive: 'Full archive →',
      modal: {
        dialogLabel: 'Video demonstration',
        close: 'Close',
        play: 'Play',
        pause: 'Pause',
        mute: 'Mute',
        unmute: 'Unmute',
        fullscreen: 'Fullscreen',
        exitFullscreen: 'Exit fullscreen',
        previous: 'Previous demo',
        next: 'Next demo',
        seek: 'Video progress',
        reelLabel: 'Available demos',
        shortcuts: 'Space play/pause · M mute · F fullscreen · Esc close',
        error: 'Could not load the video right now.',
        retry: 'Try again',
      },
    },
    experience: {
      label: 'Professional experience',
      title: 'Trajectory',
      role: 'Software Developer',
      company: 'Optsolv',
      period: 'Jun 2024 — Present',
      lead: (
        <>
          I build corporate applications end to end — combining solid
          engineering with direct client alignment from discovery to production{' '}
          <em className="text-ember">deploy</em> — across healthcare, industry,
          logistics, environment and real estate.
        </>
      ),
      scopeLabel: 'Scope',
      stackLabel: 'Stack',
      sectorLabel: 'Sector',
      hint: 'Scroll — one chapter at a time',
      downloadCv: 'Download CV',
      current: 'Current',
      moreSector: 'Ongoing',
      moreTitle: 'And more',
      moreSubtitle: 'in progress · evolving · organizing',
      moreText:
        'The trajectory continues — new products, experiments and clients in constant development. This is only the beginning.',
    },
    craft: {
      label: 'Tools of the trade',
      statement: (
        <>
          With AI, <br />
          <em className="text-ember">no shortcuts.</em>
        </>
      ),
      products: 'Products',
      steps: {
        plan: ['I', 'decide'],
        ai: ['AI', 'writes'],
        test: ['Tests', 'prove'],
        review: ['AI', 'reviews'],
        sign: ['I', 'sign off'],
      },
      hint: 'Switch a step off.',
      without: {
        plan: 'With no decision, AI builds the wrong thing.',
        ai: 'With no AI, it would be piece by piece.',
        test: 'With no tests, the defect gets through.',
        review: 'With no review, nothing lines up.',
        sign: 'With no signature, it does not ship.',
      },
      categories: {
        frontend: 'Interfaces',
        backend: 'Services & APIs',
        data: 'Data',
        ops: 'Infrastructure',
      },
    },
    contact: {
      label: 'Next chapter',
      title: { opening: 'Let’s build', something: 'something', lasting: 'that lasts' },
      blurb: 'Tap what fits and the letter writes itself. All it needs is where to reply.',
      askCta: 'Hiring? See if the role fits me',
      what: {
        legend: 'What is it about?',
        options: {
          ai: { chip: 'AI product', title: 'an AI product', line: 'I want to build an AI product and would like your help.' },
          agent: { chip: 'AI agent', title: 'an AI agent', line: 'I want to put an AI agent to work with my team.' },
          web: { chip: 'Web system', title: 'a web system', line: 'I need a web system made to measure.' },
          integration: { chip: 'Integration', title: 'an integration', line: 'I need to connect systems that do not talk to each other today.' },
          job: { chip: 'Role on my team', title: 'a team', line: 'I have a role on my team and would like to talk about it.' },
          talk: { chip: 'Just talk', title: 'a conversation', line: 'I would like to trade ideas about technology.' },
        },
      },
      when: {
        legend: 'When?',
        options: {
          now: { chip: 'Now', line: 'We can start right away.' },
          months: { chip: 'Coming months', line: 'The plan is for the coming months.' },
          open: { chip: 'No date', line: 'There is no date yet.' },
        },
      },
      letter: {
        subject: 'Letter to Marcus',
        greeting: 'Hi Marcus,',
        blank: 'Pick a subject and this part writes itself.',
        note: 'Want to say more? Type or speak.',
        speak: 'Dictate by voice',
        stop: 'Stop listening',
        listening: 'Go ahead…',
        transcribed: 'Listening. Your browser transcribes, and only the text is sent.',
        denied: 'I could not use the microphone. You can type here.',
        reply: 'Reply to (your email)',
        sign: 'Signed',
        send: 'Send letter',
        ownMail: 'Send from my own email',
        missing: 'Pick a subject or write a line.',
        sent: 'Sent',
        sentTo: (email) => `Letter sent. I will reply to ${email}.`,
        again: 'Write another',
      },
      form: {
        name: 'Name',
        email: 'Email',
        message: 'Message',
        sending: 'Sending…',
        error: 'The letter did not go out. Try again in a few seconds or send it from your own email.',
      },
    },
    blog: {
      nav: 'Notes',
      label: 'Engineering notes',
      title: 'Field notes',
      lead: 'Studies, project post-mortems and whatever the industry just threw at us — written to make it stick, published in case it helps.',
      filters: {
        all: 'All',
        allTags: 'All topics',
        language: 'Language',
        clear: 'Clear filters',
        results: (count) => (count === 1 ? '1 entry' : `${count} entries`),
      },
      readingTime: (minutes) => `${minutes} min read`,
      empty: 'Nothing published here yet. Check back soon.',
      loading: 'Loading entries…',
      error: 'Could not load the entries.',
      retry: 'Try again',
      featured: 'Featured',
      unlistedNotice:
        'This entry is not publicly listed — you arrived through a direct link.',
      entry: (number) => `No. ${number}`,
      readEntry: 'Read entry',
      rss: 'Subscribe via RSS',
      stats: {
        entries: 'Entries',
        topics: 'Topics',
        reading: 'Reading',
        updated: 'Updated',
        minutes: (minutes) => `${minutes} min`,
      },
      read: 'Read',
      inProgress: (percent) => `${percent}% read`,
      body: {
        copy: 'Copy',
        copied: 'Copied',
        code: 'Code block',
        takeaways: 'In short',
        note: (number) => `Note ${number}`,
        notes: 'Notes',
        step: (current, total) => `Step ${current} of ${total}`,
        lines: (spec) => (/[-,]/.test(spec) ? `Lines ${spec}` : `Line ${spec}`),
        sectionLink: 'Copy link to this section',
        callout: { info: 'Note', tip: 'Tip', warn: 'Heads up', danger: 'Careful' },
      },
      post: {
        back: 'Back to notes',
        toc: 'In this entry',
        resume: (percent) => `You stopped at ${percent}% of this entry.`,
        resumeAction: 'Pick up where I left off',
        neighbors: 'Neighbouring entries',
        previous: 'Previous entry',
        next: 'Next entry',
        quote: {
          toolbar: 'Share passage',
          link: 'Copy link',
          text: 'Copy quote',
          copied: 'Copied',
        },
        remaining: (minutes) =>
          minutes <= 1 ? 'Under 1 min left' : `${minutes} min left`,
        finished: 'Finished',
        updated: (date) => `Updated ${date}`,
        share: 'Share',
        copyLink: 'Copy link',
        copied: 'Link copied',
        askDossier: 'Ask Dossier',
        readAlso: 'Read next',
        translationAvailable: 'Ler em português',
        notFound: 'Entry not found',
        notFoundBody:
          'This link may have moved, or the entry has not been published yet.',
        backToIndex: 'See all entries',
        agentExport: {
          label: 'For agents / Markdown',
          copyPrompt: 'Copy agent summary',
          copiedPrompt: 'Summary copied',
          copyMarkdown: 'Copy Markdown',
          copiedMarkdown: 'Markdown copied',
          downloadMd: 'Export .md',
        },
      },
    },
    agent: {
      nav: 'Ask',
      pageTitle: 'Query the dossier',
      pageHeading: (
        <>
          What would you like to know about{' '}
          <em className="font-display-italic pl-[0.02em] pr-[0.09em] text-ember">Marcus</em>?
        </>
      ),
      pageSubtitle:
        'Answers grounded in shipped code and client work — or paste a role to map evidence.',
      drawerHeading: 'Interactive dossier',
      newChat: 'New thread',
      expandFull: 'Full page',
      assistantTurnLabel: 'Dossier response',
      stoppedNotice: 'Generation stopped.',
      copyAnswer: 'Copy',
      copiedAnswer: 'Copied',
      shareLink: 'Copy link',
      copiedLink: 'Link copied',
      followupsLabel: 'Follow-ups',
      queue: {
        heading: (count) => (count === 1 ? '1 queued' : `${count} queued`),
        addHint: 'Press Enter to queue while streaming…',
        sendNow: 'Send now',
        remove: 'Remove from queue',
        clearAll: 'Clear queue',
      },
      lenses: {
        label: 'Lens',
        recruiter: 'Recruiter',
        recruiterHint: 'Role fit, impact, and availability',
        engineer: 'Engineer',
        engineerHint: 'Architecture, stack, and systems craft',
        client: 'Client',
        clientHint: 'Discovery, scoping, and production delivery',
      },
      input: {
        ariaLabel: 'Ask Marcus’s dossier',
        placeholder: 'Ask anything, type / or paste a job description…',
        fitPlaceholder: 'Paste a job description or drop a .txt/.md file…',
        commandsLabel: 'Commands',
        slashToggle: 'Slash commands',
        attachFile: 'Attach job description (.txt / .md)',
        removeCommand: 'Remove command',
        kbdMove: 'move',
        kbdPick: 'pick',
        kbdClose: 'close',
        send: 'Send',
        stop: 'Stop',
      },
      voice: {
        start: 'Dictate question by voice',
        listening: 'Listening… speak your question',
        discard: 'Discard',
        unsupported: 'Speech recognition is unavailable in this browser.',
      },
      tools: {
        running: (count) =>
          count === 1 ? 'Querying 1 source…' : `Querying ${count} sources…`,
        summary: (count, totalMs, evidenceCount) =>
          `${count} ${count === 1 ? 'tool' : 'tools'} · ${totalMs}ms · ${evidenceCount} ${evidenceCount === 1 ? 'source' : 'sources'}`,
        viewJson: 'JSON',
        hideJson: 'Hide',
      },
      citations: {
        sourcesLabel: 'Sources',
        openSource: 'Open source',
      },
      fit: {
        heading: 'Evidence-based fit',
        verifiedShort: 'verified',
        gapsShort: 'unlisted',
        copyBrief: 'Copy .md',
        copiedBrief: 'Copied',
        downloadBrief: 'Download .md',
        printPdf: 'PDF',
        shareLink: 'Copy link',
        copiedLink: 'Link copied',
        verifiedLabel: 'Verified evidence',
        gapsLabel: 'Not listed in public dossier',
        noMatches:
          'No specific technologies extracted — include the role’s tech stack or responsibilities.',
        noGaps:
          'No technologies outside the public stack were detected in the text.',
        adjacentPrefix: 'Adjacent',
        academicOnly: 'Coursework only',
      },
      terrain: {
        title: 'GitHub Activity Terrain',
        viewToggleLabel: 'Contribution graph view mode',
        flat: 'Flat',
        terrain: 'Terrain',
        less: 'Less',
        more: 'More',
        dragHint: 'Drag to rotate · arrows to inspect',
        latestRelease: 'Latest release',
        activeDays: (days) => `${days} active days`,
        streak: (days) => `${days}d max streak`,
        windowSummary: (total, weeks) =>
          `${total.toLocaleString('en-US')} contributions in the last ${weeks} weeks`,
        dayReadout: (count, dayLabel) =>
          `${count} ${count === 1 ? 'contribution' : 'contributions'} on ${dayLabel}`,
        canvasAria: (total, weeks) =>
          `3D GitHub Activity Terrain: ${total.toLocaleString('en-US')} contributions over ${weeks} weeks. Use arrow keys to read each day.`,
      },
      approval: {
        defaultSubject: 'Dossier inquiry',
        toLabel: 'To',
        subjectLabel: 'Subject',
        inboxTag: 'Direct to Marcus’s inbox',
        confirmSend: 'Send',
        undo: 'Undo',
        cancel: 'Discard',
        dismissed: 'Draft discarded.',
        sentSuccess: 'Delivered to Marcus’s inbox.',
        sentReceipt: (name) => `Sent to ${name} · just now`,
        fillRequired: 'Please enter your name, valid email, and message first.',
        sendError: 'Could not send right now — please try again.',
        offlineFallback: 'Inbox is temporarily offline — please email directly.',
        openedMailto: 'Opened your email client with the draft.',
        namePlaceholder: 'Your name',
        emailPlaceholder: 'you@company.com',
        downloadPt: 'CV (PT-BR)',
        downloadEn: 'Resume (EN)',
      },
      meter: {
        ariaLabel: (total) => `${total} indexed sources. Show breakdown`,
        sourcesUnit: 'sources',
        popoverTitle: 'Indexed context',
        projects: 'Public projects',
        clients: 'Client deliveries',
        stack: 'Technologies',
        notes: 'Dossier notes',
        posts: 'Journal entries',
        sections: 'Journal sections',
        turns: 'Session turns',
        runtimeLabel: 'Local · deterministic',
        verifiedStatus: 'Verified dossier',
        liveCms: 'Live CMS',
        staticSeed: 'Static seed',
        modeLabel: 'Runtime',
        modeAuto: 'Hybrid',
        modeLocal: 'Local',
        edgeReady: (model) => `Edge LLM · ${model}`,
        edgeStandby: 'Local · Edge ready for key',
        rateLimitNote: 'Edge rate limit reached — answered by the local deterministic engine.',
      },
    },
    marquee: ['Build', 'Learn', 'Iterate', 'Repeat'],
    cursor: { view: 'VIEW', drag: 'DRAG', play: 'WATCH' },
    shortLinks: {
      heading: 'Short links (/r/:slug) & UTM',
      hint: 'Create first-party domain short links for your résumé, LinkedIn, bio and WhatsApp. The edge redirect applies UTM tags and the browser strips them from the address bar automatically.',
      presetsLabel: 'Portfolio presets',
      presets: {
        linkedin: 'LinkedIn (/r/linkedin)',
        cv: 'PDF Résumé (/r/cv)',
        github: 'GitHub README (/r/github)',
        ig: 'Instagram Bio (/r/ig)',
        wpp: 'WhatsApp (/r/wpp)',
        email: 'Email Signature (/r/email)',
      },
      fields: {
        slug: 'Short slug',
        slugHint: '2–32 chars: lowercase letters, digits and hyphens.',
        slugUpdateHint: 'Slug already exists — saving updates its target and UTM parameters.',
        slugError: 'Use 2 to 32 lowercase letters, digits or hyphens.',
        target: 'Target route',
        targetStaticGroup: 'Portfolio routes',
        targetPostsGroup: 'Journal entries',
        targetError: 'Choose an allowlisted internal portfolio route.',
        utmSource: 'utm_source',
        utmSourceHint: 'e.g. linkedin, cv, github, whatsapp',
        utmSourceError: 'Enter a source (utm_source).',
        utmMedium: 'utm_medium',
        utmMediumHint: 'e.g. profile, pdf, readme, bio, share',
        utmMediumError: 'Enter a medium (utm_medium).',
        utmCampaign: 'utm_campaign',
        utmCampaignHint: 'Optional (e.g. portfolio, curriculo, role-rust)',
        utmCampaignError: 'Up to 80 characters.',
      },
      targets: {
        home: '/ (Home)',
        blogPt: '/blog (Journal PT)',
        blogEn: '/en/blog (Journal EN)',
        askPt: '/ask (AI Dossier PT)',
        askEn: '/en/ask (AI Dossier EN)',
        about: '/about (About)',
        contact: '/contact (Contact)',
        kitPt: '/kit/front-end (Kit PT)',
        kitEn: '/en/kit/front-end (Kit EN)',
      },
      preview: {
        shortLabel: 'First-party short link',
        longLabel: 'Long UTM link (secondary option)',
        createAction: 'Create short link',
        updateAction: 'Update short link',
        copyShort: 'Copy short',
        copyLong: 'Copy long UTM',
        testLink: 'Test ↗',
        demoBanner: 'Demo mode — Firebase is not configured, so created links stay in this tab only.',
      },
      list: {
        heading: 'Active short links',
        count: (count) => (count === 1 ? '1 active link' : `${count} active links`),
        loading: 'Loading short links…',
        emptyTitle: 'No short links saved yet',
        emptyBody: 'Pick a preset above (such as /r/linkedin or /r/cv) and save to activate instant edge redirects.',
        destinationCol: 'Target',
        utmCol: 'UTM attribution',
        actionsCol: 'Actions',
        copyAction: 'Copy',
        testAction: 'Test ↗',
        editAction: 'Edit',
        deleteAction: 'Delete',
        deleteTitle: (slug) => `Delete /r/${slug}?`,
        deleteDescription: (slug) =>
          `/r/${slug} will stop applying UTM parameters and fall back to redirecting to the home page (/).`,
        deleteConfirm: 'Delete link',
        savedCreated: (slug) => `Short link /r/${slug} created and live.`,
        savedUpdated: (slug) => `Short link /r/${slug} updated.`,
        saveError: 'Could not save the short link to Firestore.',
        deletedSuccess: (slug) => `Short link /r/${slug} deleted.`,
        deleteError: 'Could not delete the short link.',
        loadError: 'Could not load short links from Firestore.',
      },
    },
  },
}
