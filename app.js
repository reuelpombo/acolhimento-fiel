document.addEventListener("DOMContentLoaded", () => {
  // CONTROLE DO AVISO OBRIGATÓRIO DE SEGURANÇA E LGPD
  const safetyModal = document.getElementById("safetyModal");
  const checkAceite = document.getElementById("checkAceite");
  const btnAceitarAviso = document.getElementById("btnAceitarAviso");

  const jaAceitouNaSessao = sessionStorage.getItem("af_aviso_aceito") === "sim";

  if (safetyModal) {
    if (jaAceitouNaSessao) {
      safetyModal.classList.add("hidden");
    } else {
      document.body.classList.add("modal-open");
    }

    checkAceite.addEventListener("change", () => {
      btnAceitarAviso.disabled = !checkAceite.checked;
    });

    btnAceitarAviso.addEventListener("click", () => {
      if (!checkAceite.checked) return;
      sessionStorage.setItem("af_aviso_aceito", "sim");
      safetyModal.classList.add("hidden");
      document.body.classList.remove("modal-open");
    });
  }

  // LISTA DE VOLUNTÁRIOS ATIVOS
  const ativos = VOLUNTARIOS.filter((v) => v.ativo);

  // Elementos da tela
  const metricCidades = document.getElementById("metricCidades");
  const metricVoluntarios = document.getElementById("metricVoluntarios");
  const previewList = document.getElementById("previewList");
  const resumoCidades = document.getElementById("resumoCidades");
  const ufFilters = document.getElementById("ufFilters");
  const citiesGrid = document.getElementById("citiesGrid");
  const buscaCidade = document.getElementById("buscaCidade");

  const sectionCidades = document.getElementById("cidades");
  const viewVoluntarios = document.getElementById("viewVoluntarios");
  const btnVoltarCidades = document.getElementById("btnVoltarCidades");
  const btnHomeLogo = document.getElementById("btnHomeLogo");

  const cidadeUfBadge = document.getElementById("cidadeUfBadge");
  const cidadeQtdBadge = document.getElementById("cidadeQtdBadge");
  const cidadeTitulo = document.getElementById("cidadeTitulo");
  const volunteersGrid = document.getElementById("volunteersGrid");

  const btnContatoCoordenacao = document.getElementById("btnContatoCoordenacao");
  const anoAtual = document.getElementById("anoAtual");

  // Ano automático no rodapé
  anoAtual.textContent = new Date().getFullYear();

  // Link de contato da coordenação
  const msgCoordenacao = encodeURIComponent(
    "Olá! Vi o site Acolhimento Fiel e gostaria de falar com a coordenação sobre indicar voluntários/igreja."
  );
  btnContatoCoordenacao.href = `https://wa.me/${WHATSAPP_COORDENACAO}?text=${msgCoordenacao}`;

  // Agrupa voluntários por Cidade + UF
  function agruparPorCidade(lista) {
    const mapa = new Map();
    lista.forEach((v) => {
      const chave = `${v.cidade.trim()}|${v.uf.trim().toUpperCase()}`;
      if (!mapa.has(chave)) {
        mapa.set(chave, {
          cidade: v.cidade.trim(),
          uf: v.uf.trim().toUpperCase(),
          nomeEstado: obterNomeEstado(v.uf.trim().toUpperCase()),
          voluntarios: []
        });
      }
      mapa.get(chave).voluntarios.push(v);
    });

    return Array.from(mapa.values()).sort((a, b) =>
      a.cidade.localeCompare(b.cidade, "pt-BR")
    );
  }

  function obterNomeEstado(uf) {
    const estados = {
      RS: "Rio Grande do Sul",
      SC: "Santa Catarina",
      PR: "Paraná",
      SP: "São Paulo",
      RJ: "Rio de Janeiro",
      MG: "Minas Gerais"
    };
    return estados[uf] || uf;
  }

  function iniciais(nome) {
    return nome
      .split(" ")
      .filter(Boolean)
      .slice(0, 1)
      .map((p) => p[0].toUpperCase())
      .join("");
  }

  function normalizarTexto(texto) {
    return texto
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  const cidades = agruparPorCidade(ativos);
  let ufSelecionada = "TODAS";
  let termoBusca = "";

  // Atualiza métricas no Hero
  metricCidades.textContent = cidades.length;
  metricVoluntarios.textContent = ativos.length;

  // Renderiza card de prévia no Hero (até 3 exemplos)
  previewList.innerHTML = ativos
    .slice(0, 3)
    .map(
      (v) => `
      <div class="preview-item">
        <div class="preview-item-left">
          <div class="avatar-circle">${iniciais(v.nome)}</div>
          <div>
            <strong>${v.nome}</strong>
            <small>${v.cidade} - ${v.uf}</small>
          </div>
        </div>
        <div class="wpp-dot" aria-hidden="true">↗</div>
      </div>
    `
    )
    .join("");

  // Renderiza filtros de estado (UF)
  function renderizarFiltrosUF() {
    const contagemUF = {};
    cidades.forEach((c) => {
      contagemUF[c.uf] = (contagemUF[c.uf] || 0) + 1;
    });

    const ufs = Object.keys(contagemUF).sort();
    let html = `
      <button type="button" class="uf-chip ${ufSelecionada === "TODAS" ? "active" : ""}" data-uf="TODAS">
        Todas <span>${cidades.length}</span>
      </button>
    `;

    ufs.forEach((uf) => {
      html += `
        <button type="button" class="uf-chip ${ufSelecionada === uf ? "active" : ""}" data-uf="${uf}">
          ${uf} <span>${contagemUF[uf]}</span>
        </button>
      `;
    });

    ufFilters.innerHTML = html;

    ufFilters.querySelectorAll(".uf-chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        ufSelecionada = btn.dataset.uf;
        renderizarFiltrosUF();
        renderizarCidades();
      });
    });
  }

  // Renderiza grade de cidades
  function renderizarCidades() {
    const filtradas = cidades.filter((c) => {
      const bateUF = ufSelecionada === "TODAS" || c.uf === ufSelecionada;
      const bateBusca = normalizarTexto(c.cidade).includes(normalizarTexto(termoBusca));
      return bateUF && bateBusca;
    });

    const qtdTexto =
      filtradas.length === 1
        ? "1 cidade com voluntários disponíveis."
        : `${filtradas.length} cidades com voluntários disponíveis.`;
    resumoCidades.textContent = `${qtdTexto} Escolha a sua para pedir uma oração.`;

    if (filtradas.length === 0) {
      citiesGrid.innerHTML = `
        <div class="empty-state">
          Nenhuma cidade encontrada para "<strong>${termoBusca}</strong>".
          Tente limpar a busca ou escolher outro estado.
        </div>
      `;
      return;
    }

    citiesGrid.innerHTML = filtradas
      .map((c) => {
        const labelQtd =
          c.voluntarios.length === 1
            ? "1 voluntário"
            : `${c.voluntarios.length} voluntários`;

        return `
          <button type="button" class="city-card" data-cidade="${c.cidade}" data-uf="${c.uf}">
            <div class="city-card-top">
              <div class="pin-icon" aria-hidden="true">📍</div>
              <span class="count-badge">${labelQtd}</span>
            </div>
            <div>
              <h3>${c.cidade}</h3>
              <p>${c.nomeEstado}</p>
            </div>
            <span class="city-card-link">Ver voluntários &rsaquo;</span>
          </button>
        `;
      })
      .join("");

    citiesGrid.querySelectorAll(".city-card").forEach((card) => {
      card.addEventListener("click", () => {
        abrirCidade(card.dataset.cidade, card.dataset.uf);
      });
    });
  }

  // Abre a lista de voluntários da cidade clicada
  function abrirCidade(nomeCidade, uf) {
    const cidadeObj = cidades.find((c) => c.cidade === nomeCidade && c.uf === uf);
    if (!cidadeObj) return;

    cidadeUfBadge.textContent = cidadeObj.nomeEstado.toUpperCase();
    cidadeQtdBadge.textContent =
      cidadeObj.voluntarios.length === 1
        ? "1 voluntário ativo"
        : `${cidadeObj.voluntarios.length} voluntários ativos`;
    cidadeTitulo.textContent = `Oração em ${cidadeObj.cidade} - ${cidadeObj.uf}`;

    volunteersGrid.innerHTML = cidadeObj.voluntarios
      .map((v) => {
        const mensagem = encodeURIComponent(
          `Olá, ${v.nome}! Encontrei seu contato no Acolhimento Fiel e gostaria de pedir uma oração.`
        );
        const linkWpp = `https://wa.me/${v.whatsapp}?text=${mensagem}`;

        return `
          <article class="volunteer-card">
            <div class="volunteer-top">
              <div class="avatar-circle">${iniciais(v.nome)}</div>
              <div class="volunteer-info">
                <h3>${v.nome}</h3>
                <div class="volunteer-role">${v.cargo} • ${v.igreja}</div>
                <span class="tag-verified">✓ Intercessor Verificado</span>
              </div>
            </div>

            <div class="volunteer-details">
              <div><strong>Telefone:</strong> ${v.telefoneExibicao}</div>
              <div><strong>Bairro/Região:</strong> ${v.bairro}</div>
              <div><strong>Horário:</strong> ${v.horario}</div>
            </div>

            <a href="${linkWpp}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-full">
              Chamar no WhatsApp
            </a>
          </article>
        `;
      })
      .join("");

    sectionCidades.classList.add("hidden");
    viewVoluntarios.classList.remove("hidden");
    viewVoluntarios.scrollIntoView({ behavior: "smooth" });
  }

  function voltarParaCidades() {
    viewVoluntarios.classList.add("hidden");
    sectionCidades.classList.remove("hidden");
    sectionCidades.scrollIntoView({ behavior: "smooth" });
  }

  buscaCidade.addEventListener("input", (e) => {
    termoBusca = e.target.value;
    renderizarCidades();
  });

  btnVoltarCidades.addEventListener("click", voltarParaCidades);
  btnHomeLogo.addEventListener("click", () => {
    viewVoluntarios.classList.add("hidden");
    sectionCidades.classList.remove("hidden");
  });

  // Inicializa
  renderizarFiltrosUF();
  renderizarCidades();

  // CONTADOR REAL DE VISITAS (ABACUS API)
  const contadorVisitas = document.getElementById("contadorVisitas");

  if (contadorVisitas) {
    // Troque "acolhimentofiel-rs" pelo seu domínio depois do deploy, se quiser zerar para produção
    const NAMESPACE = "acolhimentofiel-rs";
    const KEY = "visitas";
    const jaContouNestaSessao = sessionStorage.getItem("af_visita_contada") === "sim";

    const endpoint = jaContouNestaSessao
      ? `https://abacus.jasoncameron.dev/get/${NAMESPACE}/${KEY}`
      : `https://abacus.jasoncameron.dev/hit/${NAMESPACE}/${KEY}`;

    fetch(endpoint)
      .then((res) => {
        if (!res.ok) throw new Error("Erro ao consultar contador");
        return res.json();
      })
      .then((data) => {
        if (typeof data.value === "number") {
          contadorVisitas.textContent = data.value.toLocaleString("pt-BR");
          if (!jaContouNestaSessao) {
            sessionStorage.setItem("af_visita_contada", "sim");
          }
        }
      })
      .catch(() => {
        contadorVisitas.textContent = "—";
      });
  }
});
