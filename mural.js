(function () {
  // ══════════════════════════════════════════════════════════════
  // CONFIGURAÇÃO DO EMAILJS — cole aqui suas 3 chaves depois de
  // criar a conta grátis em https://www.emailjs.com
  //
  // 1) Account → General → copie a "Public Key"     → EMAILJS_PUBLIC_KEY
  // 2) Email Services → adicione o Gmail → copie o "Service ID" → EMAILJS_SERVICE_ID
  // 3) Email Templates → crie um template usando as variáveis
  //    {{to_email}}, {{card_title}}, {{card_date}}, {{message}}
  //    → copie o "Template ID" → EMAILJS_TEMPLATE_ID
  //
  // Enquanto os valores abaixo tiverem "COLE_", o botão usa o
  // mailto: como reserva (continua funcionando normalmente).
  // ══════════════════════════════════════════════════════════════
  var EMAILJS_PUBLIC_KEY  = 'elAhzbNkDmw2Py-vc';
  var EMAILJS_SERVICE_ID  = 'service_d2kvkc7';
  var EMAILJS_TEMPLATE_ID = 'template_8bimhke';
  var DESTINATARIO = 'rodrigo.ferraro.dev@gmail.com';

  // ══════════════════════════════════════════════════════════════
  // CONFIGURAÇÃO DO FIREBASE — banco de dados que guarda as
  // mensagens pra sempre, visível pra qualquer pessoa que abrir
  // a página (funciona liso no GitHub Pages).
  //
  // Como pegar:
  // 1) console.firebase.google.com → "Adicionar projeto"
  // 2) Dentro do projeto → ícone "</>" (Web) → registre um app
  // 3) Copie o objeto "firebaseConfig" que aparece e cole abaixo
  // 4) No menu lateral → Firestore Database → "Criar banco de dados"
  //    → comece em modo de teste (ou configure as regras — veja
  //    o texto que te mando junto com o código)
  // ══════════════════════════════════════════════════════════════
  var firebaseConfig = {
    apiKey: "AIzaSyBfHARsW44dZrIrCAZ14MXhYFkBAFOFohU",
    authDomain: "muraldabebeca.firebaseapp.com",
    projectId: "muraldabebeca",
    storageBucket: "muraldabebeca.firebasestorage.app",
    messagingSenderId: "506473995430",
    appId: "1:506473995430:web:d26f7aad0d92446cb3e867"
  };

  var db = null;
  if (firebaseConfig.apiKey.indexOf('COLE_') !== 0 && typeof firebase !== 'undefined') {
    firebase.initializeApp(firebaseConfig);
    db = firebase.firestore();
  }

  function emailjsConfigurado() {
    return EMAILJS_PUBLIC_KEY.indexOf('COLE_') !== 0 &&
           EMAILJS_SERVICE_ID.indexOf('COLE_') !== 0 &&
           EMAILJS_TEMPLATE_ID.indexOf('COLE_') !== 0 &&
           typeof emailjs !== 'undefined';
  }

  if (typeof emailjs !== 'undefined' && emailjsConfigurado()) {
    emailjs.init(EMAILJS_PUBLIC_KEY);
  }

  function sendViewConfirmation(btn, cardTitle, cardDate) {
    var message = 'Só pra confirmar que vi a mensagem "' + cardTitle + '"' +
      (cardDate ? ' (' + cardDate + ')' : '') + ' no mural. 💌';

    if (emailjsConfigurado()) {
      btn.disabled = true;
      btn.innerHTML = 'enviando...';

      emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, {
        to_email: DESTINATARIO,
        card_title: cardTitle,
        card_date: cardDate,
        message: message
      }).then(function () {
        btn.innerHTML = '✔ confirmação enviada!';
        setTimeout(function () {
          btn.disabled = false;
          btn.innerHTML = '👀 visualizei essa mensagem';
        }, 3500);
      }).catch(function (err) {
        console.error('Erro ao enviar via EmailJS:', err);
        btn.innerHTML = '⚠ erro ao enviar, tente de novo';
        setTimeout(function () {
          btn.disabled = false;
          btn.innerHTML = '👀 visualizei essa mensagem';
        }, 3500);
      });
    } else {
      // Reserva: chaves ainda não configuradas → abre o app de e-mail
      var subject = 'Confirmação de visualização: ' + cardTitle;
      var mailtoUrl = 'mailto:' + DESTINATARIO +
        '?subject=' + encodeURIComponent(subject) +
        '&body=' + encodeURIComponent('Oi!\n\n' + message);

      btn.disabled = true;
      btn.innerHTML = '✔ e-mail aberto, é só enviar!';
      window.location.href = mailtoUrl;

      setTimeout(function () {
        btn.disabled = false;
        btn.innerHTML = '👀 visualizei essa mensagem';
      }, 3500);
    }
  }

  var overlay = document.getElementById('muralOverlay');
  var activeClone = null;
  var activeOriginal = null;
  var activeRepliesUnsubscribe = null;

  function renderReplies(replyList, snapshot) {
    replyList.innerHTML = '';
    if (snapshot.empty) {
      var empty = document.createElement('p');
      empty.className = 'reply-empty';
      empty.textContent = 'Ainda não há respostas da bebeca.';
      var emptyGif = document.createElement('img');
      emptyGif.className = 'reply-empty-gif';
      emptyGif.src = 'assets/e74ad4b193582599.gif';
      emptyGif.alt = 'Hello Kitty com sono';
      empty.appendChild(emptyGif);
      replyList.appendChild(empty);
      return;
    }
    snapshot.forEach(function (doc) {
      var data = doc.data();
      var item = document.createElement('div');
      item.className = 'reply-item';
      var author = document.createElement('span');
      author.className = 'reply-author';
      author.textContent = data.author || 'Visitante';
      var text = document.createElement('p');
      text.className = 'reply-text';
      text.textContent = data.message || '';
      item.appendChild(author);
      item.appendChild(text);
      replyList.appendChild(item);
    });
  }

  function createReplyPanel(messageId) {
    var panel = document.createElement('section');
    panel.className = 'reply-panel';
    panel.innerHTML =
      '<div class="reply-panel-title">💬 respostas</div>' +
      '<div class="reply-list"></div>' +
      '<form class="reply-form">' +
        '<input type="text" maxlength="40" placeholder="seu nome">' +
        '<textarea rows="3" maxlength="1000" placeholder="escreva uma resposta..." required></textarea>' +
        '<button class="reply-submit" type="submit">responder 💌</button>' +
        '<p class="reply-status"></p>' +
      '</form>';

    panel.addEventListener('click', function (e) { e.stopPropagation(); });
    var list = panel.querySelector('.reply-list');
    var form = panel.querySelector('.reply-form');
    var nameInput = form.querySelector('input');
    var messageInput = form.querySelector('textarea');
    var submit = form.querySelector('button');
    var status = panel.querySelector('.reply-status');

    if (!db || !messageId) {
      form.style.display = 'none';
      list.innerHTML = '<p class="reply-empty">As respostas ficam disponíveis quando a mensagem está salva no mural.</p>';
      return panel;
    }

    activeRepliesUnsubscribe = db.collection('respostas')
      .where('mensagemId', '==', messageId)
      .onSnapshot(function (snapshot) {
        var replies = [];
        snapshot.forEach(function (doc) { replies.push({ id: doc.id, data: doc.data() }); });
        replies.sort(function (a, b) {
          return new Date(a.data.dateISO || 0) - new Date(b.data.dateISO || 0);
        });
        renderReplies(list, {
          empty: replies.length === 0,
          forEach: function (callback) { replies.forEach(function (reply) { callback({ data: function () { return reply.data; } }); }); }
        });
      }, function (err) {
        console.error('Erro ao carregar respostas:', err);
        list.innerHTML = '<p class="reply-empty">Não foi possível carregar as respostas agora.</p>';
      });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var message = messageInput.value.trim();
      if (!message) return;
      submit.disabled = true;
      status.textContent = 'enviando...';
      db.collection('respostas').add({
        mensagemId: messageId,
        author: nameInput.value.trim() || 'Visitante',
        message: message,
        dateISO: new Date().toISOString(),
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      }).then(function () {
        messageInput.value = '';
        submit.disabled = false;
        status.textContent = '✔ resposta enviada!';
        setTimeout(function () { status.textContent = ''; }, 1800);
      }).catch(function (err) {
        console.error('Erro ao salvar resposta:', err);
        submit.disabled = false;
        status.textContent = err && err.code === 'permission-denied'
          ? '⚠ sem permissão para salvar. Atualize as regras do Firestore.'
          : '⚠ não foi possível enviar a resposta. (' + ((err && err.code) || 'erro desconhecido') + ')';
      });
    });
    return panel;
  }

  function closeExpanded() {
    if (!activeClone) return;
    var clone = activeClone;

    clone.style.overflowY = 'hidden';
    clone.classList.remove('active');

    overlay.classList.remove('active');
    document.body.classList.remove('mural-locked');
    if (activeOriginal) { activeOriginal.style.visibility = ''; activeOriginal.focus({preventScroll:true}); }
    if (activeRepliesUnsubscribe) activeRepliesUnsubscribe();

    setTimeout(function () { clone.remove(); }, 260);
    activeClone = null;
    activeOriginal = null;
    activeRepliesUnsubscribe = null;
  }

  function expandCard(card) {
    if (activeClone) return;

    activeOriginal = card;

    var clone = card.cloneNode(true);
    clone.classList.add('card-expanded-clone');
    clone.classList.add('with-replies');
    clone.setAttribute('role','dialog');clone.setAttribute('aria-modal','true');clone.setAttribute('aria-label','Mensagem e respostas');
    var closeButton=document.createElement('button');closeButton.type='button';closeButton.className='expanded-close';closeButton.textContent='×';closeButton.setAttribute('aria-label','Fechar mensagem');
    closeButton.addEventListener('click',function(e){e.stopPropagation();closeExpanded();});clone.appendChild(closeButton);
    clone.style.overflowY = 'auto';

    clone.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('button, input, a, form, textarea')) return;
      e.stopPropagation();
      closeExpanded();
    });

    // Botão "visualizei essa mensagem" → abre o app de e-mail com a confirmação pronta
    var titleEl = clone.querySelector('.card-title');
    var dateEl = clone.querySelector('.card-date-str');
    var cardTitle = titleEl ? titleEl.textContent.trim() : 'mensagem do mural';
    var cardDate = dateEl ? dateEl.textContent.trim() : '';

    var confirmWrap = document.createElement('div');
    confirmWrap.className = 'view-confirm-wrap';
    var confirmBtn = document.createElement('button');
    confirmBtn.className = 'view-confirm-btn';
    confirmBtn.type = 'button';
    confirmBtn.innerHTML = '👀 visualizei essa mensagem';
    confirmWrap.appendChild(confirmBtn);
    clone.appendChild(confirmWrap);

    confirmBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      sendViewConfirmation(confirmBtn, cardTitle, cardDate);
    });

    clone.appendChild(createReplyPanel(card.dataset.id));

    document.body.appendChild(clone);
    activeClone = clone;
    closeButton.focus({preventScroll:true});
    card.style.visibility = 'hidden';

    overlay.classList.add('active');
    document.body.classList.add('mural-locked');

    void clone.offsetWidth; // força reflow antes da animação

    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        clone.classList.add('active');
        clone.addEventListener('transitionend', function onDone(e) {
          if (e.propertyName !== 'transform') return;
          clone.removeEventListener('transitionend', onDone);
          clone.style.overflowY = 'auto';
        });
      });
    });
  }

  function wireCardClick(card) {
    card.tabIndex = 0;
    card.setAttribute('aria-label', 'Abrir mensagem');
    card.addEventListener('keydown', function(e) { if(e.target === card && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); expandCard(card); } });
    card.addEventListener('click', function (e) { if (!e.target.closest('button, input, a')) expandCard(card); });
  }
  document.querySelectorAll('.card').forEach(wireCardClick);

  overlay.addEventListener('click', closeExpanded);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeExpanded();
  });

  document.addEventListener('keydown', function(e) {
    if(e.key !== 'Tab')return;
    var modal=activeClone || (addModal && addModal.classList.contains('active') ? addModal : null);
    if(!modal)return;
    var nodes=Array.from(modal.querySelectorAll('button,a,input,textarea,select,[tabindex="0"]')).filter(function(n){return !n.disabled && !n.hidden && n.getClientRects().length;});
    var first=nodes[0],last=nodes[nodes.length-1];
    if(e.shiftKey && document.activeElement===first){e.preventDefault();last.focus();}
    else if(!e.shiftKey && document.activeElement===last){e.preventDefault();first.focus();}
  });
  if(window.visualViewport)window.visualViewport.addEventListener('resize',function(){
    [activeClone,addModal].forEach(function(modal){if(modal){modal.style.maxHeight=Math.max(160,window.visualViewport.height-24)+'px';modal.style.top=window.visualViewport.offsetTop+window.visualViewport.height/2+'px';}});
  });
  // ── FILTROS (barra superior, menu de meses e sidebar) ──
  var state = { month: 'all', mood: 'all', character: 'all', pinned: false };
  var emptyState = document.getElementById('emptyState');
  var filterControls = document.querySelectorAll('[data-filter]');

  function applyFilters() {
    if (window.muralFeed) window.muralFeed.setFilters(state);
    var visibleCount = 0;
    document.querySelectorAll('.cards-grid .card').forEach(function (card) {
      var matchesMonth = state.month === 'all' || card.dataset.month === state.month;
      var matchesMood = state.mood === 'all' || card.dataset.mood === state.mood;
      var matchesChar = state.character === 'all' || card.dataset.character === state.character;
      var matchesPinned = !state.pinned || card.dataset.pinned === 'true';
      var show = matchesMonth && matchesMood && matchesChar && matchesPinned;
      card.style.display = show ? '' : 'none';
      if (show) visibleCount++;
    });
    emptyState.style.display = visibleCount === 0 && window.muralFeed && window.muralFeed.ready ? 'block' : 'none';
  }

  function updateActiveStates() {
    document.querySelectorAll('[data-filter]').forEach(function (el) {
      var type = el.dataset.filter;
      var value = el.dataset.value;
      var isActive = false;
      if (type === 'month') isActive = state.month === value;
      else if (type === 'character') isActive = state.character === value;
      else if (type === 'pinned') isActive = state.pinned === true;
      else if (type === 'mood') {
        isActive = value === 'all' ? (state.mood === 'all' && !state.pinned) : state.mood === value;
      }
      el.classList.toggle('active', isActive);
    });
  }

  filterControls.forEach(function (el) {
    el.addEventListener('click', function () {
      var type = el.dataset.filter;
      var value = el.dataset.value;

      if (type === 'month') {
        state.month = (state.month === value) ? 'all' : value;
      } else if (type === 'character') {
        state.character = (state.character === value) ? 'all' : value;
      } else if (type === 'pinned') {
        state.pinned = !state.pinned;
      } else if (type === 'mood') {
        if (value === 'all') {
          state.mood = 'all';
          state.pinned = false;
        } else {
          state.mood = (state.mood === value) ? 'all' : value;
        }
      }

      updateActiveStates();
      applyFilters();
    });
  });

  // ── NOVAS MENSAGENS (formulário + Firestore) ──
  var cardsGrid = document.querySelector('.cards-grid');
  var fab = document.getElementById('fabAdd');
  var addOverlay = document.getElementById('addOverlay');
  var addModal = document.getElementById('addModal');
  var addModalClose = document.getElementById('addModalClose');
  var addForm = document.getElementById('addForm');
  var addFormSubmit = document.getElementById('addFormSubmit');
  var addFormStatus = document.getElementById('addFormStatus');

  var MESES_PT = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
  var DIAS_PT = ['domingo','segunda-feira','terça-feira','quarta-feira','quinta-feira','sexta-feira','sábado'];
  var MOOD_EMOJI = { apaixonado: '<img alt="" width="14" height="14" src="assets/7bbf6fcab0dff207.gif" style="width:14px;height:14px;image-rendering:pixelated;vertical-align:middle;">', saudade: '<img alt="" width="14" height="14" src="assets/795dcf3468374674.gif" style="width:14px;height:14px;image-rendering:pixelated;vertical-align:middle;">', feliz: '<img alt="" width="14" height="14" src="assets/aaa2fd4348ba7812.gif" style="width:14px;height:14px;image-rendering:pixelated;vertical-align:middle;">', animado: '<img alt="" width="14" height="14" src="assets/85c5416f9777763a.gif" style="width:14px;height:14px;image-rendering:pixelated;vertical-align:middle;">' };
  var KU_IMG = '<img width="36" height="36" src="assets/b809f315032bd672.gif" style="width:36px;height:36px;image-rendering:pixelated;object-fit:contain;background:#f5f0ff;border-radius:50%;padding:2px" alt="kuromi">';
  var HK_IMG = '<img width="36" height="36" src="assets/35573d8cdd0f721b.gif" style="width:36px;height:36px;image-rendering:pixelated;object-fit:contain;background:#fff0f5;border-radius:50%;padding:2px" alt="hello kitty">';
  var MM_IMG = '<img width="36" height="36" src="assets/ba840febde78bce5.gif" style="width:36px;height:36px;image-rendering:pixelated;object-fit:contain;background:#fff0f8;border-radius:50%;padding:2px" alt="my melody">';
  var CHAR_EMOJI = { hk: HK_IMG, ku: KU_IMG, mm: MM_IMG };

  function relativeAgo(date) {
    var hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    var msgDate = new Date(date);
    msgDate.setHours(0, 0, 0, 0);
    var diffMs = hoje.getTime() - msgDate.getTime();
    var diffDays = Math.round(diffMs / 86400000);
    if (diffDays <= 0) return 'hoje';
    if (diffDays === 1) return 'ontem';
    return diffDays + ' dias atrás';
  }

  function youtubeEmbedData(rawUrl) {
    var value = String(rawUrl || '').trim();
    if (!value) return null;
    try {
      var parsed = new URL(value);
      var hostname = parsed.hostname.toLowerCase().replace(/^www\./, '');
      var parts = parsed.pathname.split('/').filter(Boolean);
      var videoId = '';
      var playlistId = parsed.searchParams.get('list') || '';

      if (hostname === 'youtu.be') {
        videoId = parts[0] || '';
      } else if (hostname === 'youtube.com' || hostname === 'm.youtube.com' || hostname === 'music.youtube.com') {
        if (parts[0] === 'watch') videoId = parsed.searchParams.get('v') || '';
        if (parts[0] === 'embed' || parts[0] === 'shorts') videoId = parts[1] || '';
      } else {
        return null;
      }

      if (/^[A-Za-z0-9_-]{6,20}$/.test(videoId)) {
        return { url: 'https://www.youtube-nocookie.com/embed/' + videoId + '?rel=0' };
      }
      if (/^[A-Za-z0-9_-]{10,80}$/.test(playlistId)) {
        return { url: 'https://www.youtube-nocookie.com/embed/videoseries?list=' + encodeURIComponent(playlistId) + '&rel=0' };
      }
      return null;
    } catch (err) {
      return null;
    }
  }

  function renderHeroYoutubePlayer(youtubeUrl) {
    var embed = youtubeEmbedData(youtubeUrl);
    var player = document.getElementById('heroMusicPlayer');
    var empty = document.getElementById('heroMusicEmpty');
    var input = document.getElementById('heroYoutubeInput');
    var saveButton = document.getElementById('heroMusicSave');
    player.innerHTML = '';

    if (!embed) {
      player.hidden = true;
      empty.hidden = false;
      setHeroMusicSaveButton(saveButton, 'salvar');
      return;
    }

    var iframe = document.createElement('iframe');
    iframe.className = 'music-player';
    iframe.src = embed.url;
    iframe.title = 'Player do YouTube Music — música dedicada para este dia';
    iframe.loading = 'lazy';
    iframe.allow = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
    iframe.setAttribute('allowfullscreen', '');
    player.appendChild(iframe);
    player.hidden = false;
    empty.hidden = true;
    setHeroMusicSaveButton(saveButton, '', true);
    if (document.activeElement !== input) input.value = youtubeUrl;
  }

  function setHeroMusicSaveButton(button, label, showGif) {
    button.classList.toggle('is-replace', !!showGif);
    button.textContent = showGif ? '' : label;
    button.setAttribute('aria-label', showGif ? 'Trocar música' : label);
    button.title = showGif ? 'Trocar música' : '';
  }

  var heroMusicForm = document.getElementById('heroMusicForm');
  var heroYoutubeInput = document.getElementById('heroYoutubeInput');
  var heroMusicSave = document.getElementById('heroMusicSave');
  var heroMusicStatus = document.getElementById('heroMusicStatus');
  var heroMusicName = document.getElementById('heroMusicName');
  var heroMusicNote = document.getElementById('heroMusicNote');
  function musicDate(entry) {
    var date = entry.dateISO ? new Date(entry.dateISO) :
      (entry.updatedAt && entry.updatedAt.toDate ? entry.updatedAt.toDate() : null);
    return date && !isNaN(date.getTime()) ? date : null;
  }


  heroMusicForm.addEventListener('submit', function (event) {
    event.preventDefault();
    if (heroMusicSave.disabled) return;
    var youtubeUrl = heroYoutubeInput.value.trim();
    if (!youtubeEmbedData(youtubeUrl)) {
      heroMusicStatus.textContent = '⚠ cole um link válido do YouTube Music.';
      heroYoutubeInput.focus();
      return;
    }
    if (!db) {
      heroMusicStatus.textContent = '⚠ o banco do mural ainda não está disponível.';
      return;
    }

    var configs = db.collection('configuracoes');
    var currentRef = configs.doc('musica-do-dia');
    var historyRef = configs.doc();
    var legacyRef = configs.doc();
    var entry = {
      type: 'music-history',
      youtubeUrl: youtubeUrl,
      name: heroMusicName.value.trim(),
      note: heroMusicNote.value.trim(),
      dateISO: new Date().toISOString()
    };
    heroMusicSave.disabled = true;
    setHeroMusicSaveButton(heroMusicSave, 'salvando...');
    heroMusicStatus.textContent = '';

    // A troca e o histórico são salvos juntos, inclusive se duas pessoas salvarem.
    db.runTransaction(function (transaction) {
      return transaction.get(currentRef).then(function (snapshot) {
        var previous = snapshot.exists ? snapshot.data() : {};
        if (previous.youtubeUrl && !previous.historyId) {
          var previousDate = musicDate(previous);
          transaction.set(legacyRef, {
            type: 'music-history', youtubeUrl: previous.youtubeUrl,
            name: previous.name || '', note: previous.note || '',
            dateISO: previousDate ? previousDate.toISOString() : null
          });
        }
        transaction.set(historyRef, entry);
        transaction.set(currentRef, {
          youtubeUrl: entry.youtubeUrl, name: entry.name, note: entry.note,
          dateISO: entry.dateISO, historyId: historyRef.id,
          updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        });
      });
    }).then(function () {
      heroMusicName.value = '';
      heroMusicNote.value = '';
      heroMusicStatus.textContent = '✔ música atualizada e guardada no nosso histórico!';
      setTimeout(function () { heroMusicStatus.textContent = ''; }, 3500);
    }).catch(function (err) {
      console.error('Erro ao salvar música e histórico:', err);
      heroMusicStatus.textContent = err && err.code === 'permission-denied'
        ? '⚠ sem permissão para salvar a música e o histórico.'
        : '⚠ não foi possível salvar. Tente novamente.';
    }).then(function () {
      heroMusicSave.disabled = false;
      setHeroMusicSaveButton(heroMusicSave, currentMusic.youtubeUrl ? '' : 'salvar', !!currentMusic.youtubeUrl);
    });
  });

  if (db) {
    var stopHeroMusic = db.collection('configuracoes').doc('musica-do-dia').onSnapshot(function (doc) {
      currentMusic = doc.exists ? doc.data() : {};
      var savedName = document.getElementById('heroMusicSavedName');
      var savedNote = document.getElementById('heroMusicSavedNote');
      savedName.textContent = currentMusic.name || '';
      savedNote.textContent = currentMusic.note || '';
      savedName.hidden = !savedName.textContent;
      savedNote.hidden = !savedNote.textContent;
      document.getElementById('heroMusicDedication').hidden = savedName.hidden && savedNote.hidden;
      renderHeroYoutubePlayer(currentMusic.youtubeUrl || '');
    }, function (err) {
      console.error('Erro ao carregar música do dia:', err);
      heroMusicStatus.textContent = '⚠ não foi possível carregar a música agora.';
    });
  }


  function getMessageImages(data) {
    var images = [];
    if (Array.isArray(data.images)) {
      images = images.concat(data.images.filter(function (image) { return image && image.url; }).map(function (image) {
        return Object.assign({ source: 'storage' }, image);
      }));
    }
    if (data.imageData && data.imageData.url) images.push(Object.assign({ source: 'inline' }, data.imageData));
    if (!images.length && data.imageUrl) images.push({ id: 'legacy', url: data.imageUrl, name: 'Imagem da mensagem' });
    return images;
  }

  function appendImageToGallery(gallery, image) {
    if (!gallery || !image || !image.url) return;
    var imageId = String(image.id || image.url);
    var duplicate = Array.prototype.some.call(gallery.querySelectorAll('.card-image-link'), function (link) {
      return link.dataset.imageId === imageId;
    });
    if (duplicate) return;

    var link = document.createElement('a');
    link.className = 'card-image-link';
    link.href = image.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.dataset.imageId = imageId;
    link.dataset.imageSource = image.source || '';
    link.setAttribute('aria-label', 'Abrir imagem em tamanho completo');

    var img = document.createElement('img');
    img.className = 'card-image';
    img.src = image.url;
    img.alt = image.name ? 'Imagem anexada: ' + image.name : 'Imagem anexada à mensagem';
    img.loading = 'lazy';
    img.decoding = 'async';
    if(image.width && image.height) { img.width = image.width; img.height = image.height; }
    link.appendChild(img);
    link.addEventListener('click', function (event) { event.stopPropagation(); });
    gallery.appendChild(link);
  }

  function renderMessageImages(card, data) {
    var gallery = card.querySelector('.card-images');
    var images = getMessageImages(data);
    var ids = new Set(images.map(function(image){return String(image.id || image.url);}));
    gallery.querySelectorAll('.card-image-link').forEach(function(link){if(!ids.has(link.dataset.imageId))link.remove();});
    images.forEach(function (image) { appendImageToGallery(gallery, image); });
    syncImageControls(card, images.length > 0);
  }

  function syncImageControls(card, hasImage) {
    var addButton = card.querySelector('.card-image-add');
    var removeButton = card.querySelector('.card-image-remove');
    if (addButton && !addButton.disabled) addButton.textContent = hasImage ? '📷 trocar imagem' : '📷 adicionar imagem';
    if (removeButton) removeButton.hidden = !hasImage;
  }

  function eachCardWithId(messageId, callback) {
    document.querySelectorAll('.card[data-id]').forEach(function (card) {
      if (card.dataset.id === messageId) callback(card);
    });
  }

  function setImageUploadState(messageId, options) {
    eachCardWithId(messageId, function (card) {
      var button = card.querySelector('.card-image-add');
      var status = card.querySelector('.card-image-status');
      if (button) {
        button.disabled = !!options.busy;
        button.textContent = options.buttonText || (card.querySelector('.card-image-link') ? '📷 trocar imagem' : '📷 adicionar imagem');
      }
      if (status) status.textContent = options.statusText || '';
    });
  }

  function appendUploadedImage(messageId, image) {
    eachCardWithId(messageId, function (card) {
      var gallery = card.querySelector('.card-images');
      if (image.source === 'inline') {
        gallery.querySelectorAll('.card-image-link[data-image-source="inline"]').forEach(function (oldImage) { oldImage.remove(); });
      }
      appendImageToGallery(gallery, image);
      syncImageControls(card, true);
    });
  }

  function setImageRemovalState(messageId, busy, statusText) {
    eachCardWithId(messageId, function (card) {
      var addButton = card.querySelector('.card-image-add');
      var removeButton = card.querySelector('.card-image-remove');
      var status = card.querySelector('.card-image-status');
      if (addButton) addButton.disabled = busy;
      if (removeButton) {
        removeButton.disabled = busy;
        removeButton.textContent = busy ? 'removendo...' : '🗑 remover imagem';
      }
      if (status) status.textContent = statusText || '';
    });
  }

  function clearMessageImages(messageId) {
    eachCardWithId(messageId, function (card) {
      var gallery = card.querySelector('.card-images');
      if (gallery) gallery.innerHTML = '';
      card.style.height = 'auto';
      card.style.minHeight = '0';
      syncImageControls(card, false);
    });
  }

  function removeMessageImages(messageId) {
    if (!window.confirm('Remover a imagem desta mensagem?')) return;
    if (!db) {
      setImageRemovalState(messageId, false, '⚠ o banco do mural ainda não está disponível.');
      return;
    }

    setImageRemovalState(messageId, true, 'removendo imagem...');
    db.collection('mensagens').doc(messageId).update({
      imageData: firebase.firestore.FieldValue.delete(),
      imageUrl: firebase.firestore.FieldValue.delete(),
      images: firebase.firestore.FieldValue.delete()
    }).then(function () {
      clearMessageImages(messageId);
      setImageRemovalState(messageId, false, '✔ imagem removida!');
      setTimeout(function () { setImageRemovalState(messageId, false, ''); }, 2200);
    }).catch(function (err) {
      console.error('Erro ao remover imagem:', err);
      setImageRemovalState(messageId, false, err && err.code === 'permission-denied'
        ? '⚠ sem permissão para alterar esta mensagem.'
        : '⚠ não foi possível remover a imagem. Tente novamente.');
    });
  }

  function compressImageForFirestore(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onerror = function () { reject(new Error('Não foi possível ler o arquivo.')); };
      reader.onload = function () {
        // GIFs pequenos são mantidos como enviados, inclusive com animação.
        if (file.type === 'image/gif' && file.size <= 480 * 1024) {
          resolve({ url: reader.result, type: file.type, size: file.size });
          return;
        }

        var img = new Image();
        img.onerror = function () { reject(new Error('O arquivo não é uma imagem válida.')); };
        img.onload = function () {
          var maxSide = 1600;
          var scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
          var width = Math.max(1, Math.round(img.naturalWidth * scale));
          var height = Math.max(1, Math.round(img.naturalHeight * scale));
          var canvas = document.createElement('canvas');
          var context = canvas.getContext('2d');
          var dataUrl = '';
          var quality = 0.84;
          var maxEncodedLength = 650000;

          for (var attempt = 0; attempt < 8; attempt++) {
            canvas.width = width;
            canvas.height = height;
            context = canvas.getContext('2d');
            context.clearRect(0, 0, width, height);
            context.drawImage(img, 0, 0, width, height);
            dataUrl = canvas.toDataURL('image/webp', quality);
            if (dataUrl.length <= maxEncodedLength) break;
            if (quality > 0.58) {
              quality -= 0.09;
            } else {
              width = Math.max(1, Math.round(width * 0.78));
              height = Math.max(1, Math.round(height * 0.78));
            }
          }

          if (!dataUrl || dataUrl.length > maxEncodedLength) {
            reject(new Error('A imagem ficou grande demais mesmo após a otimização.'));
            return;
          }
          resolve({
            url: dataUrl,
            width: width, height: height,
            type: dataUrl.slice(5, dataUrl.indexOf(';')) || 'image/webp',
            size: Math.round(dataUrl.length * 0.75)
          });
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function uploadMessageImage(messageId, file) {
    var allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    var maxSize = 10 * 1024 * 1024;

    if (!file || allowedTypes.indexOf(file.type) === -1) {
      setImageUploadState(messageId, { statusText: '⚠ escolha uma imagem JPG, PNG, WEBP ou GIF.' });
      return;
    }
    if (file.size > maxSize) {
      setImageUploadState(messageId, { statusText: '⚠ a imagem deve ter no máximo 10 MB.' });
      return;
    }
    if (!db) {
      setImageUploadState(messageId, { statusText: '⚠ o banco do mural ainda não está disponível.' });
      return;
    }

    var imageId = Date.now() + '-' + Math.random().toString(36).slice(2, 9);
    setImageUploadState(messageId, { busy: true, buttonText: 'preparando imagem...', statusText: 'otimizando para enviar mais rápido' });

    compressImageForFirestore(file).then(function (optimized) {
      var image = {
        id: imageId,
        url: optimized.url,
        name: file.name,
        type: optimized.type,
        size: optimized.size,
        width: optimized.width || 0, height: optimized.height || 0,
        source: 'inline',
        uploadedAtISO: new Date().toISOString()
      };
      setImageUploadState(messageId, { busy: true, buttonText: 'salvando imagem...', statusText: 'só mais um instante' });
      return db.collection('mensagens').doc(messageId).update({ imageData: image }).then(function () { return image; });
    }).then(function (image) {
      appendUploadedImage(messageId, image);
      setImageUploadState(messageId, { statusText: '✔ imagem adicionada!' });
      setTimeout(function () { setImageUploadState(messageId, {}); }, 2200);
    }).catch(function (err) {
      console.error('Erro ao salvar imagem:', err);
      var message = err && err.code === 'permission-denied'
        ? '⚠ sem permissão para atualizar esta mensagem no banco.'
        : '⚠ não foi possível salvar a imagem. Tente outra imagem.';
      setImageUploadState(messageId, { statusText: message });
    });
  }

  document.addEventListener('click', function (event) {
    var button = event.target.closest && event.target.closest('.card-image-add');
    if (!button) return;
    event.preventDefault();
    event.stopPropagation();
    var card = button.closest('.card');
    var input = card && card.querySelector('.card-image-input');
    if (input) input.click();
  });

  document.addEventListener('click', function (event) {
    var button = event.target.closest && event.target.closest('.card-image-remove');
    if (!button) return;
    event.preventDefault();
    event.stopPropagation();
    var card = button.closest('.card');
    if (card && card.dataset.id) removeMessageImages(card.dataset.id);
  });

  document.addEventListener('change', function (event) {
    if (!event.target.classList || !event.target.classList.contains('card-image-input')) return;
    event.stopPropagation();
    var input = event.target;
    var card = input.closest('.card');
    var file = input.files && input.files[0];
    input.value = '';
    if (card && card.dataset.id && file) uploadMessageImage(card.dataset.id, file);
  });

  // Cria o elemento DOM de um card a partir dos dados salvos
  function renderCard(id, data) {
    data = Object.assign({}, data);
    if(!['hk','ku','mm'].includes(data.character))data.character='hk';
    if(!['apaixonado','saudade','feliz','animado'].includes(data.mood))data.mood='feliz';
    var date = data.createdAt && data.createdAt.toDate ? data.createdAt.toDate() : new Date(data.dateISO || Date.now());
    var card = document.createElement('div');
    card.className = 'card ' + data.character;
    card.dataset.id = id;
    card.dataset.month = date.getFullYear() + '-' + String(date.getMonth()+1).padStart(2, '0');
    card.dataset.character = data.character;
    card.dataset.mood = data.mood;
    card.dataset.pinned = data.pinned ? 'true' : 'false';
    if (data.pinned) card.classList.add('pinned');
    if (data.fromPrincesaBeca) card.classList.add('rebeca-post');

    var moodEmoji = MOOD_EMOJI[data.mood] || '✨';
    var charEmoji = CHAR_EMOJI[data.character] || '💌';

    card.innerHTML =
      '<div class="card-accent ' + data.character + '"></div>' +
        '<div class="card-body">' +
        '<div class="card-top-row">' +
          '<div class="card-date-block">' +
            '<span class="card-weekday ' + data.character + '">' + DIAS_PT[date.getDay()] + '</span>' +
            '<span class="card-date-str">' + date.getDate() + ' ' + MESES_PT[date.getMonth()].slice(0,3) + ' ' + date.getFullYear() + '</span>' +
          '</div>' +
          '<div class="card-emoji-big">' + charEmoji + '</div>' +
        '</div>' +
        (data.fromPrincesaBeca ? '<div class="rebeca-tag">💖 mensagem da Princesa Beca</div>' : '') +
        '<div class="card-title"></div>' +
        '<div class="card-msg"></div>' +
        '<div class="card-images" aria-label="Imagens da mensagem"></div>' +
        '<div class="card-image-actions">' +
          '<div class="card-image-buttons">' +
            '<button type="button" class="card-image-add">📷 adicionar imagem</button>' +
            '<button type="button" class="card-image-remove" hidden>🗑 remover imagem</button>' +
          '</div>' +
          '<input class="card-image-input" type="file" accept="image/jpeg,image/png,image/webp,image/gif" aria-label="Selecionar imagem para esta mensagem">' +
          '<p class="card-image-status" aria-live="polite"></p>' +
        '</div>' +
      '</div>' +
      '<div class="card-footer">' +
        '<div class="mood-tag ' + data.mood + '">' + moodEmoji + ' ' + data.mood + '</div>' +
        '<span class="card-ago">' + relativeAgo(date) + '</span>' +
      '</div>';

    // texto via textContent evita qualquer HTML indevido digitado no formulário
    card.querySelector('.card-title').textContent = data.title;
    card.querySelector('.card-msg').textContent = data.message;
    renderMessageImages(card, data);

    wireCardClick(card);
    return card;
  }

  function openAddModal() {
    addModal.setAttribute('role','dialog');addModal.setAttribute('aria-modal','true');addModal.setAttribute('aria-label','Nova mensagem');
    addOverlay.classList.add('active');
    addModal.classList.add('active');
    addModalClose.focus({preventScroll:true});
    document.body.classList.add('mural-locked');
  }
  function closeAddModal() {
    addOverlay.classList.remove('active');
    addModal.classList.remove('active');
    document.body.classList.remove('mural-locked');
    addFormStatus.textContent = '';
    fab.focus({preventScroll:true});
  }

  fab.addEventListener('click', openAddModal);
  addModalClose.addEventListener('click', closeAddModal);
  addOverlay.addEventListener('click', closeAddModal);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeAddModal();
  });

  addForm.addEventListener('submit', function (e) {
    e.preventDefault();

    if (!db) {
      addFormStatus.textContent = '⚠ o banco de dados ainda não foi configurado (veja firebaseConfig no código).';
      return;
    }

    var data = {
      character: document.getElementById('fCharacter').value,
      mood: document.getElementById('fMood').value,
      title: document.getElementById('fTitle').value.trim(),
      message: document.getElementById('fMessage').value.trim(),
      pinned: document.getElementById('fPinned').checked,
      fromPrincesaBeca: document.getElementById('fFromRebeca').checked,
      images: [],
      dateISO: new Date().toISOString(),
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    };

    if (!data.title || !data.message) return;

    addFormSubmit.disabled = true;
    addFormStatus.textContent = 'publicando...';

    db.collection('mensagens').add(data).then(function () {
      addForm.reset();
      addFormSubmit.disabled = false;
      addFormStatus.textContent = '✔ mensagem publicada!';
      setTimeout(closeAddModal, 900);
    }).catch(function (err) {
      console.error('Erro ao salvar no Firestore:', err);
      addFormSubmit.disabled = false;
      addFormStatus.textContent = '⚠ erro ao publicar, tente de novo.';
    });
  });

  // ── DATA DE INÍCIO DO MURAL (dia 1) ──
  var START_DATE = new Date(2026, 7, 17); // 17 de agosto de 2026 (mês 7 = agosto, base 0)

  // Ícone por mês (decorativo)
  var MONTH_ICON = {
    janeiro: '❄️', fevereiro: '💝', março: '🌷', abril: '🌸',
    maio: '🌺', junho: '☀️', julho: '🌻', agosto: '🌸',
    setembro: '🍂', outubro: '🎃', novembro: '🍁', dezembro: '🎄'
  };

  function calcDias() {
    var hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    var inicio = new Date(START_DATE);
    inicio.setHours(0, 0, 0, 0);
    return Math.floor((hoje - inicio) / 86400000);
  }

  var feedStatus = document.createElement('p');
  feedStatus.className = 'feed-status'; feedStatus.setAttribute('role', 'status');
  var statsStatus = document.createElement('p');
  statsStatus.className = 'feed-status'; statsStatus.setAttribute('role', 'status');
  var feedMore = document.createElement('button');
  feedMore.className = 'feed-more'; feedMore.textContent = 'Carregar mais mensagens';
  cardsGrid.after(feedStatus, feedMore, statsStatus);
  feedMore.hidden = !db;
  if(!db) feedStatus.textContent = 'Não foi possível conectar. Recarregue a página para tentar novamente.';
  var statsTimer, statsBusy = false;
  function scheduleStats() { clearTimeout(statsTimer); statsTimer = setTimeout(refreshStats, 1200); }
  async function refreshStats() {
    if (statsBusy || !db) return;
    statsBusy = true;
    try {
      var jobs = [ ['statEntradas', [], 'fCountAll'], ['fCountPinned', [['pinned','EQUAL',true]]] ];
      ['apaixonado','saudade','feliz','animado'].forEach(function(mood) {
        var suffix = mood[0].toUpperCase()+mood.slice(1);
        jobs.push(['fCount'+suffix, [['mood','EQUAL',mood]], 'sMood'+suffix]);
      });
      ['hk','ku','mm'].forEach(function(c) { jobs.push(['sChar'+c[0].toUpperCase()+c.slice(1), [['character','EQUAL',c]]]); });
      await Promise.all(jobs.map(async function(job) {
        var n = await MuralData.count('mensagens',job[1]);
        document.getElementById(job[0]).textContent=n;
        if(job[2]) document.getElementById(job[2]).textContent=n;
      }));
      var first = await db.collection('mensagens').orderBy('createdAt','asc').limit(1).get({source:'server'});
      var earliest = first.empty ? new Date() : first.docs[0].data().createdAt.toDate();
      var months=[], now=new Date();
      for(var d=new Date(now.getFullYear(),now.getMonth(),1);d>=new Date(earliest.getFullYear(),earliest.getMonth(),1);d=new Date(d.getFullYear(),d.getMonth()-1,1))months.push(new Date(d));
      var sidebarMonths=document.getElementById('sidebarMonths');
      var fragment=document.createDocumentFragment();
      // Sequential counts keep large histories from opening hundreds of simultaneous requests.
      for (var month of months) {
        var n=await MuralData.count('mensagens',[['createdAt','GREATER_THAN_OR_EQUAL',month],['createdAt','LESS_THAN',new Date(month.getFullYear(),month.getMonth()+1,1)]]);
        if(!n)continue;
        var item=document.createElement('button');item.type='button';item.className='sidebar-item';
        item.dataset.filter='month';item.dataset.value=month.getFullYear()+'-'+String(month.getMonth()+1).padStart(2,'0');
        item.textContent=MONTH_ICON[MESES_PT[month.getMonth()]]+' '+MESES_PT[month.getMonth()]+' '+month.getFullYear()+' · '+n;
        item.onclick=function(){state.month=state.month===this.dataset.value?'all':this.dataset.value;updateActiveStates();applyFilters();};
        fragment.appendChild(item);
      }
      sidebarMonths.replaceChildren(fragment);updateActiveStates();
      statsStatus.textContent='';
      var total=Number(document.getElementById('statEntradas').textContent);
      document.getElementById('monthHeader').style.display=total?'':'none';
      document.getElementById('monthHeaderTitle').textContent=state.month==='all'?'💌 nossas mensagens':state.month.split('-').reverse().join('/');
      document.getElementById('monthHeaderCount').textContent=total+' entradas no mural';
    } catch(error) {
      document.getElementById('statEntradas').textContent='—';
      statsStatus.textContent='Contagens globais indisponíveis. As mensagens continuam acessíveis.';
      console.error(error);
    } finally {statsBusy=false;}
  }
  if (db) {
    var cardNodes=new Map();
    window.muralFeed=new MuralData.Feed({
      size:24,button:feedMore,
      query:function(filters){
        var q=db.collection('mensagens');
        ['mood','character'].forEach(function(field){if(filters[field]!=='all')q=q.where(field,'==',filters[field]);});
        if(filters.pinned)q=q.where('pinned','==',true);
        if(filters.month!=='all'){
          var parts=filters.month.split('-').map(Number);
          q=q.where('createdAt','>=',new Date(parts[0],parts[1]-1,1)).where('createdAt','<',new Date(parts[0],parts[1],1));
        }
        return q.orderBy('createdAt','desc');
      },
      reset:function(){cardNodes.forEach(function(node){node.remove();});cardNodes.clear();emptyState.style.display='none';},
      status:function(text,busy,error){feedStatus.textContent=text;feedMore.disabled=busy;feedMore.textContent=error?'Tentar novamente':'Carregar mais mensagens';},
      render:function(docs,changes){
        var anchor=Array.from(cardNodes.values()).find(function(node){return node.getBoundingClientRect().bottom>0;});
        var top=anchor?anchor.getBoundingClientRect().top:0;
        changes.forEach(function(change){
          var id=change.doc.id,old=cardNodes.get(id);
          if(change.type==='removed'){if(activeClone&&activeClone.dataset.id===id)closeExpanded();if(old)old.remove();cardNodes.delete(id);return;}
          var card=renderCard(id,change.doc.data());
          if(old)old.replaceWith(card);cardNodes.set(id,card);
          if(activeClone&&activeClone.dataset.id===id){
            activeOriginal=card;card.style.visibility='hidden';
            ['.card-title','.card-msg'].forEach(function(selector){activeClone.querySelector(selector).textContent=card.querySelector(selector).textContent;});
            renderMessageImages(activeClone,change.doc.data());
          }
        });
        docs.sort(function(a,b){var at=a.data().createdAt,bt=b.data().createdAt;return (bt?bt.toMillis():Date.now())-(at?at.toMillis():Date.now())||b.id.localeCompare(a.id);});
        docs.forEach(function(doc,i){var node=cardNodes.get(doc.id);if(node&&cardsGrid.children[i]!==node)cardsGrid.insertBefore(node,cardsGrid.children[i]||null);});
        if(anchor&&anchor.isConnected&&window.scrollY>0)window.scrollBy(0,anchor.getBoundingClientRect().top-top);
        applyFilters();scheduleStats();
      }
    });
    feedMore.onclick=function(){window.muralFeed.more();};
    window.muralFeed.setFilters(state);
    refreshStats();
    var statsInterval=setInterval(function(){if(!document.hidden)refreshStats();},60000);
    document.querySelectorAll('.sidebar-item[data-filter]').forEach(function(item){item.tabIndex=0;item.setAttribute('role','button');item.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();item.click();}});});
    window.addEventListener('pagehide',function(){window.muralFeed.stop();clearTimeout(statsTimer);clearInterval(statsInterval);if(stopHeroMusic)stopHeroMusic();if(activeRepliesUnsubscribe)activeRepliesUnsubscribe();});
    window.addEventListener('pageshow',function(e){if(e.persisted)location.reload();});
  }

  // Dias sempre atualiza mesmo sem banco configurado
  (function () {
    var dias = calcDias();
    document.getElementById('statDias').textContent = dias + 'º';
    document.getElementById('navBadgeDias').textContent = dias + 'º dia';
    document.getElementById('statDiasLabel').textContent = dias >= 10 ? 'dias' : 'dia';
  })();
})();
