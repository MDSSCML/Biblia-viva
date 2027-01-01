// Primeiro import: a proteção contra ferramentas do desenvolvedor liga antes do resto do app.
import './devtools-guard.mjs';
import {
  createBackup,
  bibleTopics,
  formatVerseForSharing,
  formatVerseNumbers,
  normalizeText,
  parseWordQuery,
  persistSnapshot,
  prepareBibleSearch,
  readReference,
  searchBible,
  searchBibleByTerms,
  shareVerseContent,
  shareVerseText,
  validateBackup,
  wordForms,
} from './bible-core.mjs';
// A busca: por palavra, pelo nome de uma passagem e pela frase do jeito que a pessoa lembra.
import { OLD_VERSION, createBibleSearch, searchMessages, spokenName } from './bible-search.mjs';
import { knownPassageReference } from './known-passages.mjs';
// "Seu momento de hoje": passos, textos por tema e o versículo do dia.
import {
  FALLBACK_PHOTO,
  MOMENT_PHOTOS,
  MOMENT_STEPS,
  MOMENT_STORAGE_KEY,
  greeting,
  momentTexts,
  momentVerse,
  moveStep,
  passageReference,
  readMoment,
  tidyVerse,
} from './moment.mjs';
// O momento aprende com os assuntos que a pessoa procura (só neste aparelho).
import {
  AGENDA_DB_KEY,
  EMOTION_SUBJECTS,
  LEARNING_KEY,
  SIGNAL,
  SUBJECTS,
  TOPIC_SUBJECTS,
  addSignal,
  emptyLearning,
  forgetSubject,
  momentFor,
  normalizeLearning,
  notificationAgenda,
  planAgenda,
  setLearning,
  strongSubjects,
  subjectsInText,
  themeTurn,
} from './moment-learning.mjs';
// "Palavra do dia": sorteio na Bíblia inteira, com a frase completa.
import {
  DAILY_WORD_KEY,
  OLD_DAILY_KEY,
  dailyWordWithoutStorage,
  drawDailyWord,
  migrateOldDraw,
  sentencePassages,
  wordVerse,
} from './daily-word.mjs';
import { createStudyShareCard, createVerseShareCard, validateVersePhoto } from './share-card.mjs';
import {
  chosenNumbers, shareHint, shareKind, shareOptions, sharePassage, skippedNumbers, toggleNumber,
} from './share-verses.mjs';
import { requestStudy as requestLocalStudy, requestAnswer as requestLocalAnswer } from './study-client.mjs';
import { firebaseStudyConfig } from './firebase-config.mjs';
import { createFirebaseStudy, selectStudyMode } from './study-firebase.mjs';
import { readStudyPiece, readVerseStudy, runStudy, splitPhraseParagraphs, splitStudySections } from './study-ui.mjs';
// Estudos do versículo a fundo guardados no aparelho (aba "Estudos") e o texto para enviar.
import {
  createStudy,
  deleteStudy,
  findSermons,
  findStudy,
  formatStudyText,
  loadStudies,
  readSermon,
  saveStudy,
  searchStudies,
  studyCardSection,
  studyDateLabel,
  studyId,
  studyReference,
  studyTarget,
} from './saved-studies.mjs';
import { MAX_VERSE_CONTEXT_LENGTH, MAX_VERSE_LINKS_LENGTH, VERSE_CONTEXT_RADIUS } from './study-prompt.mjs';
import {
  cleanSermonChoice,
  createDraft,
  DEFAULT_MINUTES,
  formatNumber,
  joinSermonText,
  PERSONAL_KIND,
  SERMON_KINDS,
  SERMON_MINUTES,
  sermonErrorMessage,
  planPassage,
  sermonKind,
  sermonLabel,
  sermonParts,
  sermonWords,
  splitBibleReading,
  stepsFor,
  writeSermon,
} from './sermon.mjs';
// Quem fala com quem: o que o app já sabe, para a mini pregação não depender da IA nisso.
import { readVoice } from './voices.mjs';
// Devocionais: o que já foi lido, guardado e escolhido, qual é o próximo, o link e a fila da leitura em voz alta.
import {
  DEVOTIONALS_STORAGE_KEY,
  DEVOTIONALS_URL,
  afterDevotional,
  chooseStep,
  clearStep,
  devotionalIntro,
  devotionalLink,
  devotionalMessage,
  devotionalSpeech,
  devotionalsByTestament,
  emptyDevotionalState,
  followingDevotional,
  isNewDevotional,
  markDevotionalRead,
  normalizeDevotionals,
  openDevotionals,
  parseDevotionalLink,
  photoPath,
  readDevotionals,
  shownDevotionals,
  shownVerses,
  showsWholePassage,
  situationCards,
  toggleSavedDevotional,
} from './devotionals.mjs';
// Passagens ligadas (referências cruzadas da OpenBible.info, filtradas e conferidas com a BPM).
import {
  CROSS_REFS_PREVIEW,
  countByTestament,
  createCrossRefStore,
  crossRefIncludes,
  crossRefLabel,
  crossRefsOverlap,
  crossRefVerseCount,
  formatLinksForStudy,
  isOldTestament,
  readLeadingReference,
} from './cross-refs.mjs';
// Aplicativo instalável e leitura sem internet (PWA).
import { canUseLocalCopy, connectionNotice, localBibleResponse } from './offline-bible.mjs';
import { INSTALL_DISMISS_KEY, installOffer, isIosDevice } from './install.mjs';
import {
  DEFAULT_NOTIFY_TIME,
  NOTIFY_DISMISS_KEY,
  NOTIFY_STORAGE_KEY,
  NOTIFY_TIMES,
  base64UrlToBytes,
  formatNotifyTime,
  isNotifyConfigured,
  needsResync,
  normalizeNotifyTime,
  notifySupport,
  parseNotifySettings,
  parseVerseLink,
  shouldOfferNotify,
} from './notify.mjs';
import { notifyConfig } from './notify-config.mjs';
import {
  NOTIFY_MODES,
  PLAN_GROUPS,
  YEAR_PLAN_ID,
  completeDay,
  daysBetween,
  emptyPlanState,
  findPlan,
  idealStart,
  isPlanAvailable,
  leavePlan,
  markPlanReading,
  migrateLegacyProgress,
  newestPlanState,
  normalizePlanState,
  parsePlanLink,
  planInviteLink,
  planInviteMessage,
  planPrintLink,
  planNotification,
  planStatus,
  readingContext,
  restartPlan,
  seasonWindow,
  startPlan,
  yearPlanHighlight,
} from './plans.mjs';
import { readDbKey, readPlanDb, readPlanMirror, writeDbKey, writePlanState } from './plan-store.mjs';
import { createPlanDoneCard, formatPlanDate, formatPlanDayMonth } from './plan-card.mjs';
import {
  GROUP_MAX_MEMBERS,
  GROUP_START_MAX_AHEAD,
  dateInZone,
  daysBetweenKeys,
  groupInviteLink,
  groupPhase,
  joinNames,
  parseGroupLink,
  validateGroupName,
  validateNickname,
} from './group-rules.mjs';
import {
  amenMessage,
  applyGroupView,
  avatarInitial,
  avatarTone,
  dropGroupReadings,
  emptyGroupState,
  groupBackup,
  groupCredentials,
  groupInviteMessage,
  groupMemberRows,
  groupStartChoices,
  groupTodaySummary,
  isInGroup,
  joinedGroupState,
  markAmensSeen,
  needsPlanSync,
  normalizeGroupState,
  queueGroupReading,
  startLabel,
  unseenAmens,
  withGroupInfo,
} from './group.mjs';
import { newestGroupState, readGroupDb, readGroupMirror, writeGroupState } from './group-store.mjs';
import { createGroupApi, isGroupServer } from './group-api.mjs';
import {
  drawPassages,
  emotions,
  formatPassageReference,
  isPassageFavorite,
  pickVariantIndex,
  resolvePassages,
  togglePassageFavorites,
  toSpokenPassage,
} from './emotions.mjs';
import { THEME_COLORS, THEME_STORAGE_KEY, nextTheme, resolveTheme } from './theme.mjs';
// Marca-texto (cores nos versículos e lista "Marcados") e modo simples (só o essencial, botões maiores).
import {
  HIGHLIGHT_COLORS,
  countByColor,
  groupHighlights,
  highlightKey,
  highlightLabel,
  highlightReference,
  makeHighlight,
  normalizeHighlights,
  removeHighlight,
  setHighlight,
} from './highlights.mjs';
import { SIMPLE_MODE_ON, SIMPLE_MODE_STORAGE_KEY, resolveSimpleMode, simpleModeValue } from './simple-mode.mjs';
// Troca de aparelho (código, embaralhamento e servidor) e preferências que vão no backup.
import {
  TransferError,
  codeFormatMessage,
  createTransferApi,
  deriveTransferKeys,
  describeTransfer,
  describeWait,
  formatCountdown,
  formatTransferCode,
  generateOwnerToken,
  fromBase64Url,
  generateTransferCode,
  normalizeTransferCode,
  openTransfer,
  sealTransfer,
  toBase64Url,
} from './device-transfer.mjs';
import { TRANSFER_TTL_MS } from './transfer-rules.mjs';
// Cópia na nuvem ("Proteger meus dados"): código de recuperação, tranca, junção e servidor; chave de acesso.
import {
  CLOUD_CARD_KEY,
  CLOUD_KEEPALIVE_MAX_CHARS,
  CLOUD_KEY_DB_KEY,
  CLOUD_NUDGE_SNOOZE_MS,
  CLOUD_STORAGE_KEY,
  CLOUD_SYNC_INTERVAL_MS,
  CloudError,
  copyFingerprint,
  createCloudApi,
  deriveCloudKeys,
  describeCopyAge,
  emptyCloudState,
  formatRecoveryCode,
  generateRecoveryCode,
  hasUserData,
  importCloudKey,
  mergeBackups,
  normalizeCloudState,
  normalizeRecoveryCode,
  openCloudCopy,
  recoveryCodeMessage,
  sealCloudCopy,
  secretFromCode,
  shouldCheckRemote,
  shouldSendCopy,
  userDataWeight,
} from './cloud-backup.mjs';
import { createPasskeySecret, getPasskeySecret, passkeySupport } from './cloud-passkey.mjs';
// Notas prontas sobre palavras e trechos do versículo, para o "versículo a fundo".
import { findVerseNote, formatVerseNote } from './bpm-notes.mjs';
// Wikipédia: resumos sobre os nomes do versículo, para o "versículo a fundo".
import { createWikiStore, formatWikiArticles } from './wiki.mjs';
// Introdução de cada livro ("Sobre o livro"): regras dos dados de data/introducoes.json.
import {
  INTRO_GROUPS,
  countBookWords,
  introFacts,
  introNeighbors,
  introPassage,
  introRangeLabel,
  introReadingTime,
  introSectionAt,
  readBookIntros,
  splitIntroText,
} from './book-intros.mjs';
// Palavras difíceis e medidas: palavras sublinhadas no texto, a explicação e a lista completa.
import {
  GLOSSARY_CATEGORIES,
  GLOSSARY_STORAGE_KEY,
  findGlossaryEntry,
  glossaryCategoryOf,
  glossaryEquivalences,
  glossarySearchWords,
  glossaryValue,
  glossaryVerseDetails,
  parseGlossaryRef,
  resolveGlossaryEnabled,
  searchGlossary,
  selectGlossaryLinks,
} from './glossary.mjs';
import { applyPreferences, collectPreferences } from './preferences.mjs';
import {
  BIBLE_VERSIONS,
  DEFAULT_VERSION,
  VERSION_STORAGE_KEY,
  findVersion,
  formatDownloadSize,
  readVersionFile,
  resolveVersionId,
  versionField,
  versionFileUrl,
  versionOf,
  findSameVerse,
} from './bible-versions.mjs';
import {
  MAX_FREEZES,
  dateKey,
  normalizeStreak,
  registerReading,
  settleStreak,
  shiftDay,
  summarizeStreak,
} from './streak.mjs';
import {
  describeReadDay,
  findNextUnreadChapter,
  getChapterRecord,
  markChapterRead,
  normalizeReadingLog,
} from './reading-log.mjs';
// Ouvir capítulo (voz do navegador) e mapa da leitura.
import {
  DEFAULT_LISTEN_SPEED,
  LISTEN_PITCH,
  LISTEN_SPEEDS,
  LISTEN_STORAGE_KEY,
  VOICE_SAMPLE_TEXT,
  buildListenQueue,
  chooseVoice,
  describeVoice,
  isAndroidDevice,
  listenProgress,
  normalizeListenSettings,
  portugueseVoices,
  speedRate,
  stepVerse,
  voiceId,
} from './listen.mjs';
import {
  NEW_TESTAMENT_FIRST_BOOK,
  chaptersLabel,
  formatCount,
  formatPercent,
  isBookComplete,
  readingMilestones,
  summarizeReadingMap,
} from './reading-map.mjs';
import {
  DEFAULT_TEXT_SIZE,
  TEXT_SIZES,
  TEXT_SIZE_STORAGE_KEY,
  describeTextSize,
  resolveTextSize,
  stepTextSize,
} from './text-size.mjs';
import {
  ASK_CONSENT_STORAGE_KEY,
  ASK_ENABLED_STORAGE_KEY,
  answerToPlainText,
  buildAskHistory,
  normalizeQuestion,
  parseAskAnswer,
  pickSuggestions,
  resolveAskEnabled,
} from './ask.mjs';
import {
  READING_MODE_STORAGE_KEY,
  analyzeChapter,
  normalizeParts,
  stripStrayText,
  resolveReadingMode,
  sameScriptureText,
} from './conversation.mjs';

const API_BASE = 'https://bible-api.com';
const TRANSLATION = 'bpm';
const DATA_STORAGE_KEY = 'biblia-viva:data';
// Versículos do dia, os mesmos da notificação (feitos por tools/gerar-versiculos-notificacao.mjs).
const DAILY_VERSES_URL = './data/versiculos-notificacao.json';
// Sorteio do "Como você está hoje?": versículos já mostrados, frase e oração da última vez.
const MOOD_STORAGE_KEY = 'biblia-viva:mood-v1';
// Ofensiva de leitura (dias seguidos e congelamentos), separada do backup de favoritos e anotações.
const STREAK_STORAGE_KEY = 'biblia-viva:streak-v1';
// Tempo mínimo com o capítulo aberto para o fim dele contar como leitura (evita contar quem só passa de capítulo).
const MIN_CHAPTER_READ_MS = 15000;
// Capítulos já terminados no leitor (primeiro e último dia), para avisar e não contar releitura na ofensiva.
const READING_LOG_STORAGE_KEY = 'biblia-viva:reading-log-v1';
// Dica "NOVO" do botão de elo (passagens ligadas): aparece uma vez por aparelho.
const CROSS_REF_HINT_KEY = 'biblia-viva:ligacoes-dica-v1';
const STORAGE_KEYS = {
  favorites: 'biblia-viva:favorites',
  notes: 'biblia-viva:notes',
  progress: 'biblia-viva:plan-progress',
  position: 'biblia-viva:reader-position',
  // Marca-texto: fica no mesmo registro dos favoritos e anotações (campo "highlights").
  highlights: 'biblia-viva:highlights',
};
const STORAGE_FIELDS = {
  [STORAGE_KEYS.favorites]: 'favorites',
  [STORAGE_KEYS.notes]: 'notes',
  [STORAGE_KEYS.progress]: 'completedDays',
  [STORAGE_KEYS.position]: 'position',
  [STORAGE_KEYS.highlights]: 'highlights',
};
// Lista "Marcados": quantos cartões aparecem de cada vez (o resto vem com "Mostrar mais").
const HIGHLIGHTS_PAGE_SIZE = 40;

// Caminho do estudo por IA nesta página: Firebase no site publicado (por exemplo, GitHub Pages),
// servidor Node local em localhost, ou indisponível quando o Firebase não foi configurado.
const STUDY_MODE = selectStudyMode(firebaseStudyConfig, globalThis.location?.hostname);
// O SDK do Firebase só é baixado no primeiro estudo gerado, nunca ao abrir a página.
const requestFirebaseStudy = STUDY_MODE === 'firebase'
  ? createFirebaseStudy({ config: firebaseStudyConfig })
  : null;

// Passagens ligadas: um arquivo por livro em data/referencias, baixado só quando o livro é aberto
// (com a Bíblia do aparelho pronta) e guardado pelo service worker para usar sem internet.
// Artigos da Wikipédia para o "versículo a fundo", guardados no aparelho por 30 dias. Navegador que
// bloqueia o armazenamento segue sem guardar.
const wikiStore = createWikiStore({
  storage: {
    getItem: (key) => localStorage.getItem(key),
    setItem: (key, value) => localStorage.setItem(key, value),
  },
});
const crossRefStore = createCrossRefStore({
  fetchJson: async (url) => {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`As passagens ligadas responderam com erro (${response.status}).`);
    return response.json();
  },
});

// Leitura em voz alta ("Ouvir") pela Web Speech API do próprio navegador, sem rede nem chave.
// Em navegadores sem suporte, os botões de ouvir simplesmente não aparecem.
const speech = typeof globalThis.speechSynthesis === 'object'
  && globalThis.speechSynthesis !== null
  && typeof globalThis.SpeechSynthesisUtterance === 'function'
  ? globalThis.speechSynthesis
  : null;

const elements = {
  status: document.querySelector('#status-message'),
  onlineLabel: document.querySelector('#online-label'),
  onlineLabelText: document.querySelector('#online-label-text'),
  connectionBanner: document.querySelector('#connection-banner'),
  installCard: document.querySelector('#install-card'),
  installText: document.querySelector('#install-text'),
  installAccept: document.querySelector('#install-accept'),
  installDismiss: document.querySelector('#install-dismiss'),
  // Notificação diária.
  notifyCard: document.querySelector('#notify-card'),
  notifyCardOpen: document.querySelector('#notify-card-open'),
  notifyCardDismiss: document.querySelector('#notify-card-dismiss'),
  notifyDialog: document.querySelector('#notify-dialog'),
  notifyState: document.querySelector('#notify-state'),
  notifyHelp: document.querySelector('#notify-help'),
  notifySetup: document.querySelector('#notify-setup'),
  notifySelect: document.querySelector('#notify-select'),
  notifyPreviewTime: document.querySelector('#notify-preview-time'),
  notifySave: document.querySelector('#notify-save'),
  notifyManage: document.querySelector('#notify-manage'),
  notifyTest: document.querySelector('#notify-test'),
  notifyDisable: document.querySelector('#notify-disable'),
  streakNotify: document.querySelector('#streak-notify'),
  streakNotifyText: document.querySelector('#streak-notify-text'),
  streakNotifyButton: document.querySelector('#streak-notify-button'),
  installNav: document.querySelector('#install-nav'),
  bookSelect: document.querySelector('#book-select'),
  chapterSelect: document.querySelector('#chapter-select'),
  previous: document.querySelector('#previous-chapter'),
  next: document.querySelector('#next-chapter'),
  previousBottom: document.querySelector('#previous-chapter-bottom'),
  nextBottom: document.querySelector('#next-chapter-bottom'),
  backToTop: document.querySelector('#back-to-top'),
  readerToolbar: document.querySelector('.reader-toolbar'),
  chapterTitle: document.querySelector('#chapter-title'),
  chapterPosition: document.querySelector('#chapter-position'),
  translationLabel: document.querySelector('#translation-label'),
  verseList: document.querySelector('#verse-list'),
  // "Pergunte sobre o capítulo": chave, campo fixo e painel.
  askSwitch: document.querySelector('#ask-switch'),
  askSwitchState: document.querySelector('#ask-switch-state'),
  askSwitchStatus: document.querySelector('#ask-switch-status'),
  askDock: document.querySelector('#ask-dock'),
  askOpen: document.querySelector('#ask-open'),
  askOpenLabel: document.querySelector('#ask-open-label'),
  askDialog: document.querySelector('#ask-dialog'),
  askTitle: document.querySelector('#ask-title'),
  closeAsk: document.querySelector('#close-ask'),
  askContext: document.querySelector('#ask-context'),
  askFootnote: document.querySelector('#ask-footnote'),
  askThread: document.querySelector('#ask-thread'),
  askConsent: document.querySelector('#ask-consent'),
  askConsentText: document.querySelector('#ask-consent-text'),
  askConsentAccept: document.querySelector('#ask-consent-accept'),
  askConsentDecline: document.querySelector('#ask-consent-decline'),
  askForm: document.querySelector('#ask-form'),
  askInput: document.querySelector('#ask-input'),
  askSend: document.querySelector('#ask-send'),
  // Seletor "Texto" / "Conversa" (só aparece nos capítulos com conversa).
  readingMode: document.querySelector('#reading-mode'),
  readingModeText: document.querySelector('#reading-mode-text'),
  readingModeChat: document.querySelector('#reading-mode-chat'),
  searchForm: document.querySelector('#search-form'),
  searchInput: document.querySelector('#search-input'),
  searchSummary: document.querySelector('#search-summary'),
  searchSummaryText: document.querySelector('#search-summary-text'),
  searchLoadMore: document.querySelector('#search-load-more'),
  searchPrefix: document.querySelector('#search-prefix'),
  searchOffer: document.querySelector('#search-offer'),
  topicGrid: document.querySelector('#topic-grid'),
  topicCount: document.querySelector('#topic-count'),
  topicResults: document.querySelector('#topic-results'),
  topicResultsTitle: document.querySelector('#topic-results-title'),
  topicResultsTotal: document.querySelector('#topic-results-total'),
  topicResultsSummary: document.querySelector('#topic-results-summary'),
  topicResultsList: document.querySelector('#topic-results-list'),
  topicLoadMore: document.querySelector('#topic-load-more'),
  // Página "Hoje": cumprimento, cartão do momento e atalhos.
  todayHeading: document.querySelector('#today-heading'),
  todayContinue: document.querySelector('#today-continue'),
  todayContinueTitle: document.querySelector('#today-continue-title'),
  todayContinueText: document.querySelector('#today-continue-text'),
  todayPlan: document.querySelector('#today-plan'),
  todayPlanTitle: document.querySelector('#today-plan-title'),
  todayPlanText: document.querySelector('#today-plan-text'),
  todayGroup: document.querySelector('#today-group'),
  todayGroupTitle: document.querySelector('#today-group-title'),
  todayGroupText: document.querySelector('#today-group-text'),
  todayMood: document.querySelector('#today-mood'),
  moodCheck: document.querySelector('#mood-check'),
  todaySearch: document.querySelector('#today-search'),
  // Palavra do dia (sorteio na Bíblia inteira): a linha e o que ela abre.
  todayWord: document.querySelector('#today-word'),
  todayWordText: document.querySelector('#today-word-text'),
  wordPanel: document.querySelector('#word-panel'),
  wordText: document.querySelector('#word-text'),
  wordReference: document.querySelector('#word-reference'),
  wordRead: document.querySelector('#word-read'),
  wordFavorite: document.querySelector('#word-favorite'),
  wordShare: document.querySelector('#word-share'),
  wordStudy: document.querySelector('#word-study'),
  brandLink: document.querySelector('#brand-link'),
  dailyDate: document.querySelector('#daily-verse-date'),
  dailyClock: document.querySelector('#daily-verse-clock'),
  dailyTitle: document.querySelector('#daily-verse-title'),
  dailyText: document.querySelector('#daily-verse-text'),
  dailyReference: document.querySelector('#daily-verse-reference'),
  momentCard: document.querySelector('#moment-card'),
  momentIntro: document.querySelector('#moment-intro'),
  momentStart: document.querySelector('#moment-start'),
  momentDone: document.querySelector('#moment-done'),
  momentAgain: document.querySelector('#moment-again'),
  momentWhy: document.querySelector('#moment-why'),
  // Janela "Como o momento é escolhido".
  learnDialog: document.querySelector('#learn-dialog'),
  learnClose: document.querySelector('#learn-close'),
  learnSwitch: document.querySelector('#learn-switch'),
  learnState: document.querySelector('#learn-state'),
  learnEmpty: document.querySelector('#learn-empty'),
  learnList: document.querySelector('#learn-list'),
  learnClear: document.querySelector('#learn-clear'),
  // Janela "Seu momento de hoje".
  momentDialog: document.querySelector('#moment-dialog'),
  momentBody: document.querySelector('#moment-body'),
  momentBack: document.querySelector('#moment-back'),
  momentClose: document.querySelector('#moment-close'),
  momentProgress: document.querySelector('#moment-progress'),
  momentBreath: document.querySelector('#moment-breath'),
  momentVerse: document.querySelector('#moment-verse'),
  momentReference: document.querySelector('#moment-reference'),
  momentPassageTitle: document.querySelector('#moment-passage-title'),
  momentPassageListen: document.querySelector('#moment-passage-listen'),
  momentContext: document.querySelector('#moment-context'),
  momentPassage: document.querySelector('#moment-passage'),
  momentWord: document.querySelector('#moment-word'),
  momentWordListen: document.querySelector('#moment-word-listen'),
  momentQuestion: document.querySelector('#moment-question'),
  momentHint: document.querySelector('#moment-hint'),
  momentNote: document.querySelector('#moment-note'),
  momentNoteInfo: document.querySelector('#moment-note-info'),
  momentPrayer: document.querySelector('#moment-prayer'),
  momentPrayerListen: document.querySelector('#moment-prayer-listen'),
  momentBlessing: document.querySelector('#moment-blessing'),
  momentStreakTitle: document.querySelector('#moment-streak-title'),
  momentStreakWeek: document.querySelector('#moment-streak-week'),
  momentShareVerse: document.querySelector('#moment-share-verse'),
  momentShare: document.querySelector('#moment-share'),
  momentNext: document.querySelector('#moment-next'),
  momentMore: document.querySelector('#moment-more'),
  dailyRead: document.querySelector('#daily-read'),
  dailyFavorite: document.querySelector('#daily-favorite'),
  dailyShare: document.querySelector('#daily-share'),
  dailyStudy: document.querySelector('#daily-study'),
  studyChapter: document.querySelector('#study-chapter'),
  studyDialog: document.querySelector('#study-dialog'),
  studyTitle: document.querySelector('#study-title'),
  studyIntro: document.querySelector('#study-intro'),
  studyReference: document.querySelector('#study-reference'),
  studyPassage: document.querySelector('#study-passage'),
  studyConsent: document.querySelector('#study-consent'),
  studyConsentText: document.querySelector('#study-consent-text'),
  // Ajustar: tipo de culto e minutos da mini pregação.
  studyAdjust: document.querySelector('#study-adjust'),
  studyAdjustValue: document.querySelector('#study-adjust-value'),
  studyKinds: document.querySelector('#study-kinds'),
  studyKindHint: document.querySelector('#study-kind-hint'),
  studyMinutesField: document.querySelector('#study-minutes-field'),
  studyMinutes: document.querySelector('#study-minutes'),
  studySizeHint: document.querySelector('#study-size-hint'),
  studySermons: document.querySelector('#study-sermons'),
  studySermonsList: document.querySelector('#study-sermons-list'),
  studyProgress: document.querySelector('#study-progress'),
  studyStatus: document.querySelector('#study-status'),
  studyResult: document.querySelector('#study-result'),
  generateStudy: document.querySelector('#generate-study'),
  cancelStudy: document.querySelector('#cancel-study'),
  // Estudo pronto: barra de enviar e copiar.
  studyBar: document.querySelector('#study-bar'),
  studyBarStatus: document.querySelector('#study-bar-status'),
  sendStudy: document.querySelector('#send-study'),
  copyStudy: document.querySelector('#copy-study'),
  // Janela "Enviar o estudo".
  studyShareDialog: document.querySelector('#study-share-dialog'),
  studyShareTitle: document.querySelector('#study-share-title'),
  studyShareOptions: document.querySelector('#study-share-options'),
  studyShareSummaryText: document.querySelector('#study-share-summary-text'),
  studyShareFullTitle: document.querySelector('#study-share-full-title'),
  studyShareFullText: document.querySelector('#study-share-full-text'),
  studyShareImageOption: document.querySelector('#study-share-image-option'),
  studyShareImageText: document.querySelector('#study-share-image-text'),
  studySharePreview: document.querySelector('#study-share-preview'),
  studyShareSend: document.querySelector('#study-share-send'),
  studyShareStatus: document.querySelector('#study-share-status'),
  studyShareHint: document.querySelector('#study-share-hint'),
  studyShareManual: document.querySelector('#study-share-manual'),
  studyShareText: document.querySelector('#study-share-text'),
  // Passagens ligadas: painel, barra de volta no leitor e seus controles.
  linksDialog: document.querySelector('#links-dialog'),
  linksReference: document.querySelector('#links-reference'),
  linksVerse: document.querySelector('#links-verse'),
  linksSummary: document.querySelector('#links-summary'),
  linksFilters: document.querySelector('#links-filters'),
  linksList: document.querySelector('#links-list'),
  linksMore: document.querySelector('#links-more'),
  linksStudy: document.querySelector('#links-study'),
  linksStudyButton: document.querySelector('#links-study-button'),
  closeLinks: document.querySelector('#close-links'),
  crossRefBar: document.querySelector('#cross-ref-bar'),
  crossRefBack: document.querySelector('#cross-ref-back'),
  crossRefBackLabel: document.querySelector('#cross-ref-back-label'),
  crossRefList: document.querySelector('#cross-ref-list'),
  crossRefClose: document.querySelector('#cross-ref-close'),
  crossRefPosition: document.querySelector('#cross-ref-position'),
  crossRefNext: document.querySelector('#cross-ref-next'),
  crossRefNextLabel: document.querySelector('#cross-ref-next-label'),
  favoriteCount: document.querySelector('#favorite-count'),
  favoritesList: document.querySelector('#favorites-list'),
  // Página "Favoritos": abas (favoritos e marcados) e a lista do marca-texto.
  savedTabFavorites: document.querySelector('#saved-tab-favorites'),
  savedTabHighlights: document.querySelector('#saved-tab-highlights'),
  savedTabFavoritesCount: document.querySelector('#saved-tab-favorites-count'),
  savedTabHighlightsCount: document.querySelector('#saved-tab-highlights-count'),
  // Aba "Estudos" (versículo a fundo guardado no aparelho).
  savedTabStudies: document.querySelector('#saved-tab-studies'),
  savedTabStudiesCount: document.querySelector('#saved-tab-studies-count'),
  studiesPanel: document.querySelector('#studies-panel'),
  studiesSearchField: document.querySelector('#studies-search-field'),
  studiesSearch: document.querySelector('#studies-search'),
  studiesSummary: document.querySelector('#studies-summary'),
  studiesList: document.querySelector('#studies-list'),
  studiesNote: document.querySelector('#studies-note'),
  favoritesPanel: document.querySelector('#favorites-panel'),
  highlightsPanel: document.querySelector('#highlights-panel'),
  highlightTools: document.querySelector('#highlight-tools'),
  highlightFilters: document.querySelector('#highlight-filters'),
  highlightSort: document.querySelector('#highlight-sort'),
  highlightsSummary: document.querySelector('#highlights-summary'),
  highlightsList: document.querySelector('#highlights-list'),
  highlightsMore: document.querySelector('#highlights-more'),
  // Avisos só para leitores de tela (marca-texto e modo simples).
  liveAnnouncer: document.querySelector('#live-announcer'),
  // Modo simples: chave no painel "Aa" e botão no rodapé.
  simpleModeSwitch: document.querySelector('#simple-mode-switch'),
  simpleModeState: document.querySelector('#simple-mode-state'),
  simpleModeFooter: document.querySelector('#simple-mode-footer'),
  // Troca de aparelho: botão do rodapé e a janela (uma parte para cada passo).
  // Versões da Bíblia: botão no título do capítulo, item no painel "Aa", janela e crédito no fim do capítulo.
  versionOpen: document.querySelector('#version-open'),
  versionSetting: document.querySelector('#version-setting'),
  versionSettingName: document.querySelector('#version-setting-name'),
  versionDialog: document.querySelector('#version-dialog'),
  versionList: document.querySelector('#version-list'),
  versionMessage: document.querySelector('#version-message'),
  closeVersion: document.querySelector('#close-version'),
  sourceCaption: document.querySelector('#source-caption'),
  // Palavras difíceis e medidas: chave e botão no painel "Aa"; janela com a explicação e a lista.
  glossarySwitch: document.querySelector('#glossary-switch'),
  glossaryState: document.querySelector('#glossary-state'),
  glossaryOpen: document.querySelector('#glossary-open'),
  glossaryDialog: document.querySelector('#glossary-dialog'),
  glossaryBack: document.querySelector('#glossary-back'),
  glossaryEyebrow: document.querySelector('#glossary-eyebrow'),
  glossaryTitle: document.querySelector('#glossary-title'),
  closeGlossary: document.querySelector('#close-glossary'),
  glossaryEntry: document.querySelector('#glossary-entry'),
  glossarySummary: document.querySelector('#glossary-summary'),
  glossaryMeasure: document.querySelector('#glossary-measure'),
  glossaryMeasureLines: document.querySelector('#glossary-measure-lines'),
  glossaryVerse: document.querySelector('#glossary-verse'),
  glossaryVerseTitle: document.querySelector('#glossary-verse-title'),
  glossaryVerseList: document.querySelector('#glossary-verse-list'),
  glossaryNote: document.querySelector('#glossary-note'),
  glossaryRelated: document.querySelector('#glossary-related'),
  glossaryRelatedList: document.querySelector('#glossary-related-list'),
  glossaryRead: document.querySelector('#glossary-read'),
  glossarySearch: document.querySelector('#glossary-search'),
  glossaryApprox: document.querySelector('#glossary-approx'),
  glossaryAll: document.querySelector('#glossary-all'),
  glossaryListView: document.querySelector('#glossary-list-view'),
  glossaryQuery: document.querySelector('#glossary-query'),
  glossaryFilters: document.querySelector('#glossary-filters'),
  glossaryCount: document.querySelector('#glossary-count'),
  glossaryList: document.querySelector('#glossary-list'),
  transferOpen: document.querySelector('#transfer-open'),
  transferDialog: document.querySelector('#transfer-dialog'),
  transferTitle: document.querySelector('#transfer-title'),
  transferMessage: document.querySelector('#transfer-message'),
  transferStart: document.querySelector('#transfer-start'),
  transferSend: document.querySelector('#transfer-send'),
  transferSendList: document.querySelector('#transfer-send-list'),
  transferGenerate: document.querySelector('#transfer-generate'),
  transferCodeView: document.querySelector('#transfer-code-view'),
  transferCode: document.querySelector('#transfer-code'),
  transferCountdown: document.querySelector('#transfer-countdown'),
  transferWait: document.querySelector('#transfer-wait'),
  transferCopy: document.querySelector('#transfer-copy'),
  transferNew: document.querySelector('#transfer-new'),
  transferCancel: document.querySelector('#transfer-cancel'),
  transferReceive: document.querySelector('#transfer-receive'),
  transferInput: document.querySelector('#transfer-input'),
  transferInputError: document.querySelector('#transfer-input-error'),
  transferFetch: document.querySelector('#transfer-fetch'),
  transferConfirm: document.querySelector('#transfer-confirm'),
  transferConfirmList: document.querySelector('#transfer-confirm-list'),
  transferReplace: document.querySelector('#transfer-replace'),
  transferApply: document.querySelector('#transfer-apply'),
  transferDiscard: document.querySelector('#transfer-discard'),
  transferDone: document.querySelector('#transfer-done'),
  transferDoneTitle: document.querySelector('#transfer-done-title'),
  transferDoneText: document.querySelector('#transfer-done-text'),
  transferDoneAction: document.querySelector('#transfer-done-action'),
  // Introdução dos livros: botão da barra do leitor, cartão do capítulo 1, botão do mapa e a janela.
  introOpen: document.querySelector('#intro-open'),
  introCard: document.querySelector('#intro-card'),
  introCardTitle: document.querySelector('#intro-card-title'),
  introCardText: document.querySelector('#intro-card-text'),
  mapBookIntro: document.querySelector('#map-book-intro'),
  introDialog: document.querySelector('#intro-dialog'),
  introEyebrow: document.querySelector('#intro-eyebrow'),
  introTitle: document.querySelector('#intro-title'),
  closeIntro: document.querySelector('#close-intro'),
  introStatus: document.querySelector('#intro-status'),
  introStatusText: document.querySelector('#intro-status-text'),
  introRetry: document.querySelector('#intro-retry'),
  introBody: document.querySelector('#intro-body'),
  introPhrase: document.querySelector('#intro-phrase'),
  introFacts: document.querySelector('#intro-facts'),
  introAuthor: document.querySelector('#intro-author'),
  introDate: document.querySelector('#intro-date'),
  introAudience: document.querySelector('#intro-audience'),
  introContext: document.querySelector('#intro-context'),
  introSummary: document.querySelector('#intro-summary'),
  introOutline: document.querySelector('#intro-outline'),
  introVerses: document.querySelector('#intro-verses'),
  introTip: document.querySelector('#intro-tip'),
  introLinks: document.querySelector('#intro-links'),
  introRead: document.querySelector('#intro-read'),
  introPrevious: document.querySelector('#intro-previous'),
  introNext: document.querySelector('#intro-next'),
  // Cópia na nuvem: botão do rodapé, cartão do topo e a janela.
  cloudOpen: document.querySelector('#cloud-open'),
  cloudCard: document.querySelector('#cloud-card'),
  cloudCardTitle: document.querySelector('#cloud-card-title'),
  cloudCardText: document.querySelector('#cloud-card-text'),
  cloudCardAccept: document.querySelector('#cloud-card-accept'),
  cloudCardDismiss: document.querySelector('#cloud-card-dismiss'),
  cloudDialog: document.querySelector('#cloud-dialog'),
  cloudTitle: document.querySelector('#cloud-title'),
  cloudMessage: document.querySelector('#cloud-message'),
  cloudStart: document.querySelector('#cloud-start'),
  cloudChoosePasskey: document.querySelector('#cloud-choose-passkey'),
  cloudChooseCode: document.querySelector('#cloud-choose-code'),
  cloudChooseRecover: document.querySelector('#cloud-choose-recover'),
  cloudCodeView: document.querySelector('#cloud-code-view'),
  cloudCodeLabel: document.querySelector('#cloud-code-label'),
  cloudCode: document.querySelector('#cloud-code'),
  cloudCopy: document.querySelector('#cloud-copy'),
  cloudCodeHelp: document.querySelector('#cloud-code-help'),
  cloudCodeCheck: document.querySelector('#cloud-code-check'),
  cloudCodeSaved: document.querySelector('#cloud-code-saved'),
  cloudCodeActivate: document.querySelector('#cloud-code-activate'),
  cloudCodeBack: document.querySelector('#cloud-code-back'),
  cloudStatus: document.querySelector('#cloud-status'),
  cloudState: document.querySelector('#cloud-status .cloud-state'),
  cloudStateTitle: document.querySelector('#cloud-state-title'),
  cloudStateMethod: document.querySelector('#cloud-state-method'),
  cloudStateWhen: document.querySelector('#cloud-state-when'),
  cloudUnlockHelp: document.querySelector('#cloud-unlock-help'),
  cloudUnlock: document.querySelector('#cloud-unlock'),
  cloudSyncNow: document.querySelector('#cloud-sync-now'),
  cloudShowCode: document.querySelector('#cloud-show-code'),
  cloudStop: document.querySelector('#cloud-stop'),
  cloudFactRecover: document.querySelector('#cloud-fact-recover'),
  cloudRecover: document.querySelector('#cloud-recover'),
  cloudRecoverPasskey: document.querySelector('#cloud-recover-passkey'),
  cloudCodeInput: document.querySelector('#cloud-code-input'),
  cloudCodeInputError: document.querySelector('#cloud-code-input-error'),
  cloudRecoverCode: document.querySelector('#cloud-recover-code'),
  cloudConfirm: document.querySelector('#cloud-confirm'),
  cloudConfirmLabel: document.querySelector('#cloud-confirm-label'),
  cloudConfirmList: document.querySelector('#cloud-confirm-list'),
  cloudMerge: document.querySelector('#cloud-merge'),
  cloudApply: document.querySelector('#cloud-apply'),
  cloudDiscard: document.querySelector('#cloud-discard'),
  cloudStopView: document.querySelector('#cloud-stop-view'),
  cloudStopConfirm: document.querySelector('#cloud-stop-confirm'),
  cloudDone: document.querySelector('#cloud-done'),
  cloudDoneTitle: document.querySelector('#cloud-done-title'),
  cloudDoneText: document.querySelector('#cloud-done-text'),
  cloudDoneAction: document.querySelector('#cloud-done-action'),
  // Planos de leitura.
  plansCatalog: document.querySelector('#plans-catalog'),
  plansCurrent: document.querySelector('#plans-current'),
  plansLoading: document.querySelector('#plans-loading'),
  plansGroups: document.querySelector('#plans-groups'),
  plansYear: document.querySelector('#plans-year'),
  plansYearEyebrow: document.querySelector('#plans-year-eyebrow'),
  plansYearTitle: document.querySelector('#plans-year-title'),
  plansYearText: document.querySelector('#plans-year-text'),
  plansYearChips: document.querySelector('#plans-year-chips'),
  plansYearStart: document.querySelector('#plans-year-start'),
  planDetail: document.querySelector('#plan-detail'),
  planBack: document.querySelector('#plan-back'),
  planInviteNote: document.querySelector('#plan-invite-note'),
  planDetailIcon: document.querySelector('#plan-detail-icon'),
  planDetailEyebrow: document.querySelector('#plan-detail-eyebrow'),
  planDetailTitle: document.querySelector('#plan-detail-title'),
  planDetailDescription: document.querySelector('#plan-detail-description'),
  planStatDays: document.querySelector('#plan-stat-days'),
  planStatMinutes: document.querySelector('#plan-stat-minutes'),
  planStatChapters: document.querySelector('#plan-stat-chapters'),
  planDetailProgress: document.querySelector('#plan-detail-progress'),
  planDetailProgressText: document.querySelector('#plan-detail-progress-text'),
  planDetailBar: document.querySelector('#plan-detail-bar'),
  planDetailStart: document.querySelector('#plan-detail-start'),
  planDetailInvite: document.querySelector('#plan-detail-invite'),
  planDetailRestart: document.querySelector('#plan-detail-restart'),
  planDetailNow: document.querySelector('#plan-detail-now'),
  planDetailSeason: document.querySelector('#plan-detail-season'),
  planDetailPrint: document.querySelector('#plan-detail-print'),
  planDetailLeave: document.querySelector('#plan-detail-leave'),
  planDaysTitle: document.querySelector('#plan-days-title'),
  planDaysList: document.querySelector('#plan-days-list'),
  planDaysMore: document.querySelector('#plan-days-more'),
  planReadingBar: document.querySelector('#plan-reading-bar'),
  planReadingName: document.querySelector('#plan-reading-name'),
  planReadingTitle: document.querySelector('#plan-reading-title'),
  planReadingDay: document.querySelector('#plan-reading-day'),
  planReadingProgress: document.querySelector('#plan-reading-progress'),
  planDayEnd: document.querySelector('#plan-day-end'),
  planDayEndTitle: document.querySelector('#plan-day-end-title'),
  planDayEndText: document.querySelector('#plan-day-end-text'),
  planDayEndAction: document.querySelector('#plan-day-end-action'),
  planDayEndSecondary: document.querySelector('#plan-day-end-secondary'),
  planDayEndTomorrow: document.querySelector('#plan-day-end-tomorrow'),
  // Grupo de leitura (telas dentro da seção dos planos e duas janelas).
  planDetailGroup: document.querySelector('#plan-detail-group'),
  planDetailGroupLabel: document.querySelector('#plan-detail-group-label'),
  groupCreate: document.querySelector('#group-create'),
  groupCreateBack: document.querySelector('#group-create-back'),
  groupCreateBackLabel: document.querySelector('#group-create-back-label'),
  groupCreateEyebrow: document.querySelector('#group-create-eyebrow'),
  groupCreateTitle: document.querySelector('#group-create-title'),
  groupCreateIntro: document.querySelector('#group-create-intro'),
  groupCreatePlanIcon: document.querySelector('#group-create-plan-icon'),
  groupCreatePlanTitle: document.querySelector('#group-create-plan-title'),
  groupCreatePlanMeta: document.querySelector('#group-create-plan-meta'),
  groupCreateForm: document.querySelector('#group-create-form'),
  groupNameField: document.querySelector('#group-name-field'),
  groupName: document.querySelector('#group-name'),
  groupStartOptions: document.querySelector('#group-start-options'),
  groupNicknameField: document.querySelector('#group-nickname-field'),
  groupNickname: document.querySelector('#group-nickname'),
  groupCreateWarning: document.querySelector('#group-create-warning'),
  groupCreateError: document.querySelector('#group-create-error'),
  groupCreateSubmit: document.querySelector('#group-create-submit'),
  groupJoin: document.querySelector('#group-join'),
  groupJoinLoading: document.querySelector('#group-join-loading'),
  groupJoinContent: document.querySelector('#group-join-content'),
  groupJoinTitle: document.querySelector('#group-join-title'),
  groupJoinText: document.querySelector('#group-join-text'),
  groupJoinDays: document.querySelector('#group-join-days'),
  groupJoinMinutes: document.querySelector('#group-join-minutes'),
  groupJoinPeopleLabel: document.querySelector('#group-join-people-label'),
  groupJoinPeople: document.querySelector('#group-join-people'),
  groupJoinMembers: document.querySelector('#group-join-members'),
  groupJoinUnavailable: document.querySelector('#group-join-unavailable'),
  groupJoinForm: document.querySelector('#group-join-form'),
  groupJoinNickname: document.querySelector('#group-join-nickname'),
  groupJoinWarning: document.querySelector('#group-join-warning'),
  groupJoinError: document.querySelector('#group-join-error'),
  groupJoinSubmit: document.querySelector('#group-join-submit'),
  groupJoinCancel: document.querySelector('#group-join-cancel'),
  groupView: document.querySelector('#group-view'),
  groupBack: document.querySelector('#group-back'),
  groupCreated: document.querySelector('#group-created'),
  groupTitle: document.querySelector('#group-title'),
  groupMeta: document.querySelector('#group-meta'),
  groupOffline: document.querySelector('#group-offline'),
  groupSync: document.querySelector('#group-sync'),
  groupSyncTitle: document.querySelector('#group-sync-title'),
  groupSyncText: document.querySelector('#group-sync-text'),
  groupSyncAction: document.querySelector('#group-sync-action'),
  groupToday: document.querySelector('#group-today'),
  groupTodayEyebrow: document.querySelector('#group-today-eyebrow'),
  groupTodayTitle: document.querySelector('#group-today-title'),
  groupTodayText: document.querySelector('#group-today-text'),
  groupTodayAction: document.querySelector('#group-today-action'),
  groupMembersTitle: document.querySelector('#group-members-title'),
  groupMembersCount: document.querySelector('#group-members-count'),
  groupMembersBar: document.querySelector('#group-members-bar'),
  groupMembers: document.querySelector('#group-members'),
  groupMembersNote: document.querySelector('#group-members-note'),
  groupDaysSection: document.querySelector('#group-days-section'),
  groupDays: document.querySelector('#group-days'),
  groupInviteText: document.querySelector('#group-invite-text'),
  groupInviteWhatsapp: document.querySelector('#group-invite-whatsapp'),
  groupInviteCopy: document.querySelector('#group-invite-copy'),
  groupInviteClosed: document.querySelector('#group-invite-closed'),
  groupRename: document.querySelector('#group-rename'),
  groupRenameCurrent: document.querySelector('#group-rename-current'),
  groupToggleInvites: document.querySelector('#group-toggle-invites'),
  groupManage: document.querySelector('#group-manage'),
  groupLeave: document.querySelector('#group-leave'),
  groupOptionsNote: document.querySelector('#group-options-note'),
  planDayEndGroup: document.querySelector('#plan-day-end-group'),
  planDayEndGroupText: document.querySelector('#plan-day-end-group-text'),
  planDayEndGroupOpen: document.querySelector('#plan-day-end-group-open'),
  groupRenameDialog: document.querySelector('#group-rename-dialog'),
  groupRenameForm: document.querySelector('#group-rename-form'),
  closeGroupRename: document.querySelector('#close-group-rename'),
  groupRenameInput: document.querySelector('#group-rename-input'),
  groupRenameError: document.querySelector('#group-rename-error'),
  groupRenameCancel: document.querySelector('#group-rename-cancel'),
  groupRenameSave: document.querySelector('#group-rename-save'),
  groupManageDialog: document.querySelector('#group-manage-dialog'),
  closeGroupManage: document.querySelector('#close-group-manage'),
  groupManageList: document.querySelector('#group-manage-list'),
  groupManageError: document.querySelector('#group-manage-error'),
  planDoneDialog: document.querySelector('#plan-done-dialog'),
  planDoneTitle: document.querySelector('#plan-done-title'),
  planDoneText: document.querySelector('#plan-done-text'),
  planDoneCard: document.querySelector('#plan-done-card'),
  planDoneShare: document.querySelector('#plan-done-share'),
  planDoneWhatsapp: document.querySelector('#plan-done-whatsapp'),
  planDoneDownload: document.querySelector('#plan-done-download'),
  planDoneNext: document.querySelector('#plan-done-next'),
  closePlanDone: document.querySelector('#close-plan-done'),
  exportBackup: document.querySelector('#export-backup'),
  importBackup: document.querySelector('#import-backup'),
  importFile: document.querySelector('#import-file'),
  noteDialog: document.querySelector('#note-dialog'),
  noteForm: document.querySelector('#note-form'),
  noteTitle: document.querySelector('#note-dialog-title'),
  noteReference: document.querySelector('#note-reference'),
  noteVerse: document.querySelector('#note-verse'),
  noteText: document.querySelector('#note-text'),
  deleteNote: document.querySelector('#delete-note'),
  shareDialog: document.querySelector('#share-dialog'),
  shareBody: document.querySelector('#share-body'),
  closeShare: document.querySelector('#close-share'),
  shareTitle: document.querySelector('#share-dialog-title'),
  shareVerses: document.querySelector('#share-verses'),
  shareVersesLabel: document.querySelector('#share-verses-label'),
  shareNumbers: document.querySelector('#share-numbers'),
  shareComplete: document.querySelector('#share-complete'),
  shareHint: document.querySelector('#share-hint'),
  shareText: document.querySelector('#share-text'),
  sharePreviewBox: document.querySelector('#share-preview-box'),
  sharePreview: document.querySelector('#share-preview'),
  shareLong: document.querySelector('#share-long'),
  shareAsImage: document.querySelector('#share-as-image'),
  shareInstructions: document.querySelector('#share-instructions'),
  shareImageButton: document.querySelector('#share-image'),
  shareTextButton: document.querySelector('#share-text-native'),
  downloadShareImage: document.querySelector('#download-share-image'),
  copyShareText: document.querySelector('#copy-share-text'),
  sharePhotoPicker: document.querySelector('#share-photo-picker'),
  sharePhoto: document.querySelector('#share-photo'),
  sharePhotoName: document.querySelector('#share-photo-name'),
  removeSharePhoto: document.querySelector('#remove-share-photo'),
  moodGrid: document.querySelector('#mood-grid'),
  moodSheet: document.querySelector('#mood-sheet'),
  moodSheetEmoji: document.querySelector('#mood-sheet-emoji'),
  moodSheetLabel: document.querySelector('#mood-sheet-label'),
  moodWelcome: document.querySelector('#mood-welcome'),
  moodStatus: document.querySelector('#mood-status'),
  moodVerses: document.querySelector('#mood-verses'),
  moodPrayerText: document.querySelector('#mood-prayer-text'),
  moodPrayerListen: document.querySelector('#mood-prayer-listen'),
  moodMore: document.querySelector('#mood-more'),
  themeToggle: document.querySelector('#theme-toggle'),
  themeColorMeta: document.querySelector('meta[name="theme-color"]'),
  streakButton: document.querySelector('#streak-button'),
  streakCount: document.querySelector('#streak-count'),
  streakUnit: document.querySelector('#streak-unit'),
  streakDialog: document.querySelector('#streak-dialog'),
  streakDialogCount: document.querySelector('#streak-dialog-count'),
  streakDialogUnit: document.querySelector('#streak-dialog-unit'),
  streakMessage: document.querySelector('#streak-message'),
  streakWeek: document.querySelector('#streak-week'),
  streakFreezeSlots: document.querySelector('#streak-freeze-slots'),
  streakFreezeCount: document.querySelector('#streak-freeze-count'),
  streakFreezeText: document.querySelector('#streak-freeze-text'),
  streakBest: document.querySelector('#streak-best'),
  streakToast: document.querySelector('#streak-toast'),
  readerBottomNav: document.querySelector('.reader-bottom-nav'),
  readNotice: document.querySelector('#read-notice'),
  readNoticeTitle: document.querySelector('#read-notice-title'),
  readNoticeText: document.querySelector('#read-notice-text'),
  readNoticeNext: document.querySelector('#read-notice-next'),
  textSizeControl: document.querySelector('.text-size-control'),
  textSizeToggle: document.querySelector('#text-size-toggle'),
  textSizePanel: document.querySelector('#text-size-panel'),
  textSizeDecrease: document.querySelector('#text-size-decrease'),
  textSizeIncrease: document.querySelector('#text-size-increase'),
  textSizeLabel: document.querySelector('#text-size-label'),
  textSizeDots: document.querySelector('#text-size-dots'),
  textSizeReset: document.querySelector('#text-size-reset'),
  // Ouvir capítulo: botão do leitor, player preso embaixo da tela e janela "Voz e velocidade".
  chapterHeading: document.querySelector('.chapter-heading'),
  listenChapter: document.querySelector('#listen-chapter'),
  listenChapterLabel: document.querySelector('#listen-chapter-label'),
  listenPlayer: document.querySelector('#listen-player'),
  listenTitle: document.querySelector('#listen-title'),
  listenStatus: document.querySelector('#listen-status'),
  listenProgress: document.querySelector('#listen-progress'),
  listenPrevious: document.querySelector('#listen-previous'),
  listenToggle: document.querySelector('#listen-toggle'),
  listenNext: document.querySelector('#listen-next'),
  listenSettings: document.querySelector('#listen-settings'),
  listenClose: document.querySelector('#listen-close'),
  voiceDialog: document.querySelector('#voice-dialog'),
  voiceSpeeds: document.querySelector('#voice-speeds'),
  voiceList: document.querySelector('#voice-list'),
  voiceHelp: document.querySelector('#voice-help'),
  voiceHelpText: document.querySelector('#voice-help-text'),
  voiceHelpSteps: document.querySelector('#voice-help-steps'),
  voiceAutoNext: document.querySelector('#voice-auto-next'),
  voiceKeepAwake: document.querySelector('#voice-keep-awake'),
  voiceSample: document.querySelector('#voice-sample'),
  voiceDone: document.querySelector('#voice-done'),
  closeVoice: document.querySelector('#close-voice'),
  // Mapa da leitura e janela com os capítulos de um livro.
  mapLoading: document.querySelector('#map-loading'),
  mapSummary: document.querySelector('#map-summary'),
  mapTotal: document.querySelector('#map-total'),
  mapTotalBar: document.querySelector('#map-total-bar'),
  mapTotalNote: document.querySelector('#map-total-note'),
  mapTestaments: document.querySelector('#map-testaments'),
  mapMilestones: document.querySelector('#map-milestones'),
  mapNext: document.querySelector('#map-next'),
  mapMilestoneList: document.querySelector('#map-milestone-list'),
  mapBooks: document.querySelector('#map-books'),
  mapBookDialog: document.querySelector('#map-book-dialog'),
  mapBookEyebrow: document.querySelector('#map-book-eyebrow'),
  mapBookTitle: document.querySelector('#map-book-title'),
  mapBookStatus: document.querySelector('#map-book-status'),
  mapBookBar: document.querySelector('#map-book-bar'),
  mapBookChapters: document.querySelector('#map-book-chapters'),
  mapBookContinue: document.querySelector('#map-book-continue'),
  closeMapBook: document.querySelector('#close-map-book'),
  streakMap: document.querySelector('#streak-map'),
  // Devocionais: cartão e linha da página "Hoje", página com os cartões e tela de leitura.
  todayDevotional: document.querySelector('#today-devotional'),
  todayDevotionalNew: document.querySelector('#today-devotional-new'),
  todayDevotionalPhoto: document.querySelector('#today-devotional-photo'),
  todayDevotionalTitle: document.querySelector('#today-devotional-title'),
  todayDevotionalText: document.querySelector('#today-devotional-text'),
  devotionalNow: document.querySelector('#devotional-now'),
  devotionalNowBody: document.querySelector('#devotional-now-body'),
  devotionalNowText: document.querySelector('#devotional-now-text'),
  devotionalNowDone: document.querySelector('#devotional-now-done'),
  devotionalNowOpen: document.querySelector('#devotional-now-open'),
  devotionalNowRemove: document.querySelector('#devotional-now-remove'),
  devotionalNowThanks: document.querySelector('#devotional-now-thanks'),
  devotionalIntro: document.querySelector('#devotional-intro'),
  devotionalTabs: document.querySelector('#devotional-tabs'),
  devotionalStatus: document.querySelector('#devotional-status'),
  devotionalMoments: document.querySelector('#devotional-moments'),
  devotionalGrid: document.querySelector('#devotional-grid'),
  devotionalLists: document.querySelector('#devotional-lists'),
  devotionalDialog: document.querySelector('#devotional-dialog'),
  devotionalBar: document.querySelector('#devotional-bar'),
  devotionalBarTitle: document.querySelector('#devotional-bar-title'),
  devotionalClose: document.querySelector('#devotional-close'),
  devotionalPause: document.querySelector('#devotional-pause'),
  devotionalSave: document.querySelector('#devotional-save'),
  devotionalScroll: document.querySelector('#devotional-scroll'),
  devotionalHero: document.querySelector('#devotional-hero'),
  devotionalPhoto: document.querySelector('#devotional-photo'),
  devotionalKicker: document.querySelector('#devotional-kicker'),
  devotionalTitle: document.querySelector('#devotional-title'),
  devotionalMeta: document.querySelector('#devotional-meta'),
  devotionalListen: document.querySelector('#devotional-listen'),
  devotionalListenLabel: document.querySelector('#devotional-listen-label'),
  devotionalVoiceNote: document.querySelector('#devotional-voice-note'),
  devotionalVerses: document.querySelector('#devotional-verses'),
  devotionalWhole: document.querySelector('#devotional-whole'),
  devotionalVersion: document.querySelector('#devotional-version'),
  devotionalText: document.querySelector('#devotional-text'),
  devotionalStepText: document.querySelector('#devotional-step-text'),
  devotionalStepChoose: document.querySelector('#devotional-step-choose'),
  devotionalPrayer: document.querySelector('#devotional-prayer'),
  devotionalPrayerText: document.querySelector('#devotional-prayer-text'),
  devotionalAmen: document.querySelector('#devotional-amen'),
  devotionalAfter: document.querySelector('#devotional-after'),
  devotionalAfterTitle: document.querySelector('#devotional-after-title'),
  devotionalAfterText: document.querySelector('#devotional-after-text'),
  devotionalMosaic: document.querySelector('#devotional-mosaic'),
  devotionalNext: document.querySelector('#devotional-next'),
  devotionalSend: document.querySelector('#devotional-send'),
  devotionalSendNote: document.querySelector('#devotional-send-note'),
  devotionalChapter: document.querySelector('#devotional-chapter'),
  devotionalOthers: document.querySelector('#devotional-others'),
  devotionalCredit: document.querySelector('#devotional-credit'),
};

const state = {
  // De onde veio o último texto bíblico: 'online' (bible-api) ou 'local' (arquivo BPM do aparelho).
  bibleSource: 'online',
  // Pedido de instalação guardado do navegador (beforeinstallprompt), quando ele oferece.
  installPrompt: null,
  // Notificação diária: configuração guardada, horário marcado na folha e ação em andamento.
  notify: { settings: parseNotifySettings(null), selectedTime: DEFAULT_NOTIFY_TIME, busy: false },
  books: [],
  // Versão da Bíblia do leitor e da busca (src/bible-versions.mjs). As outras partes do app
  // (versículo do dia, emoções, temas, notificação, modo conversa) usam sempre a BPM.
  version: DEFAULT_VERSION,
  // Livros das outras versões já baixados nesta visita (id -> Promise dos livros). Só a escolhida fica.
  versionBooks: new Map(),
  // Troca de versão em andamento (id), para a janela mostrar "Baixando..." e não pedir duas vezes.
  versionLoading: null,
  // Versões já guardadas no aparelho (a janela mostra "Guardada no aparelho").
  versionSaved: new Set(),
  // Aviso para depois do primeiro capítulo, quando a versão escolhida não abriu.
  versionNotice: null,
  // Elemento que abriu a janela de versões (para devolver o foco).
  versionOpener: null,
  // Palavras difíceis sublinhadas no texto (chave no painel "Aa"; ligada se a pessoa não desligou).
  glossaryEnabled: true,
  // Janela das palavras: telas abertas (explicação ou lista; "Voltar" volta uma), quem abriu, e o
  // grupo e o texto da procura na lista.
  glossary: { stack: [], opener: null, category: null, query: '' },
  // BPM inteira com as falas de Jesus marcadas: modo conversa e temas.
  bpmBooks: [],
  // Texto da versão escolhida, para a busca por palavra (BPM: o mesmo de bpmBooks).
  searchBooks: [],
  chaptersByBook: new Map(),
  currentBookId: '',
  currentChapter: 1,
  currentVerses: [],
  searchMatches: null,
  searchTerm: '',
  // O que a busca achou (SearchFound, em src/bible-search.mjs), ou { kind: 'searching' } enquanto procura.
  globalSearch: null,
  topicSearch: null,
  selectedTopicId: null,
  // Versículo do dia: lista (data/versiculos-notificacao.json), o registro de hoje e ele no formato dos
  // favoritos e anotações.
  dailyList: null,
  dailyLoading: false,
  dailyItem: null,
  dailyVerse: null,
  dailyTimer: null,
  // O versículo de hoje foi escolhido pelos assuntos que a pessoa procura?
  dailyMine: false,
  // Assuntos aprendidos e agenda dos próximos dias (src/moment-learning.mjs).
  learning: emptyLearning(),
  // true: o navegador não deixou guardar; vale o que está na memória até fechar a página.
  learningUnsaved: false,
  // Última busca que contou, para a mesma busca repetida não contar de novo.
  lastLearnedSearch: '',
  // Palavra do dia: passagens da Bíblia inteira, a de hoje e o dia dela.
  wordPassages: null,
  word: null,
  wordDay: null,
  // Momento aberto na janela: { item, verse, word, prayer, step, noteFailed }.
  moment: null,
  // Andamento de hoje quando o navegador não deixa guardar (vale só enquanto a página está aberta).
  momentProgress: null,
  // Devocionais: o que a pessoa leu, guardou e escolheu (mine), os textos (data, lidos quando fazem falta), a aba, o
  // próximo que está na página "Hoje" (today), o devocional aberto ({ item, passage, version, whole }) e a leitura em
  // voz alta dele. unsaved: o navegador não deixou guardar; vale o que está na memória. wanted: a página "Hoje" já
  // pediu os textos.
  devotional: {
    mine: emptyDevotionalState(), unsaved: false, data: null, loading: null, wanted: false, tab: 'momento', today: null, open: null, voice: null, thanksTimer: null,
  },
  activeView: 'today',
  // Dia do versículo que está no cartão ("AAAA-MM-DD").
  dailyDay: null,
  // Onde a leitura estava na tela, para voltar ao mesmo ponto pelo menu.
  readerScroll: 0,
  focusedVerse: null,
  noteTarget: null,
  // Janela de compartilhar aberta (ver shareVerse): versículo de origem, versículos do capítulo, os escolhidos e a foto.
  share: null,
  shareRequestVersion: 0,
  shareFile: null,
  shareImageUrl: null,
  favorites: readStoredArray(STORAGE_KEYS.favorites),
  notes: readStoredObject(STORAGE_KEYS.notes),
  // Marca-texto: { "JHN.3.16": { color, bookId, bookName, chapter, number, text, at } }.
  highlights: readStoredHighlights(),
  // Paleta de cores aberta (uma por vez): botão que abriu, alvo e o elemento da paleta.
  highlightPalette: null,
  // Página "Favoritos": aba aberta, filtro de cor, ordem e quantos cartões de "Marcados" aparecem.
  savedTab: 'favoritos',
  highlightFilter: 'todas',
  highlightSort: 'recentes',
  highlightLimit: HIGHLIGHTS_PAGE_SIZE,
  // Modo simples ligado? (o primeiro valor já veio do src/theme-boot.js, no atributo data-simple)
  simpleMode: false,
  // Modo simples: versículo com as ações abertas (as ações aparecem ao tocar no versículo).
  openVerseKey: null,
  // Progresso do plano antigo de 7 dias: só para levar ao plano "Sete dias de esperança" e ao backup.
  completedDays: readStoredArray(STORAGE_KEYS.progress),
  // Planos de leitura: lista (data/planos.json), andamento, plano aberto na página e cartão de conclusão.
  plans: {
    list: [],
    loaded: false,
    ready: null,
    data: emptyPlanState(),
    detailId: null,
    inviteId: null,
    daysExpanded: false,
    doneFile: null,
    doneUrl: null,
  },
  position: readStoredPosition(),
  requestVersion: 0,
  searchRequestVersion: 0,
  studyTarget: null,
  // Estudo que estava aberto quando a pessoa pediu outro: o botão da esquerda volta para ele.
  studyBack: null,
  // Minutos da última pregação escolhida nesta visita (o tipo sempre começa em "Estudo pessoal").
  sermonMinutes: DEFAULT_MINUTES,
  // Pregações pela metade (erro ou cancelamento), para continuar de onde pararam: id -> rascunho.
  sermonDrafts: new Map(),
  studyController: null,
  studyVersion: 0,
  // Passagens ligadas que foram junto no último estudo de versículo (para o cartão "Ligações na Bíblia").
  studyLinks: null,
  // Artigos da Wikipédia que foram junto no último estudo de versículo: { target, articles }.
  studyWiki: null,
  // Estudos guardados no aparelho (o mais recente primeiro) e o que acabou de ser apagado, para desfazer.
  studies: [],
  removedStudy: null,
  // Estudo na tela: { item, reopened }. reopened: veio do aparelho, não foi feito agora.
  studyOpen: null,
  // Cartão de imagem do estudo: { item, file, url }; version descarta um cartão pedido antes.
  studyImage: null,
  studyImageVersion: 0,
  // Estudo que está na janela "Enviar o estudo".
  studyShare: null,
  // Leitura única do corpus local, compartilhada pelo versículo do dia e pelas emoções.
  localCorpusPromise: null,
  // true depois que o arquivo BPM do aparelho foi lido (as passagens ligadas só aparecem com ele).
  localCorpusReady: false,
  // Passagens ligadas: ligações já carregadas por livro, painel aberto, caminho de volta e dica.
  crossRefBooks: new Map(),
  crossRefPanel: null,
  crossRefVersion: 0,
  crossRefTrail: null,
  crossRefHintShown: false,
  // Modo de leitura escolhido ("texto" ou "conversa") e conversa do capítulo aberto
  // (null quando o capítulo não tem o botão "Conversa").
  readingMode: 'texto',
  conversation: null,
  // Versículo com a barra de ações aberta no modo conversa (null = nenhuma aberta).
  chatSelectedVerse: null,
  // "Pergunte sobre o capítulo": chave ligada, consentimento dado, conversa do capítulo aberto
  // (zerada ao trocar de capítulo, porque a IA só recebe o capítulo aberto) e pedido em andamento.
  ask: {
    enabled: true,
    consent: false,
    chapterKey: null,
    turns: [],
    controller: null,
    pendingQuestion: '',
    statusTimer: null,
  },
  // Emoção aberta e versão que descarta respostas atrasadas ao trocar ou fechar a janela.
  moodEmotion: null,
  moodVersion: 0,
  // Oração sorteada na abertura atual (três linhas).
  moodPrayer: null,
  // Histórico do sorteio por emoção, lido do navegador na primeira abertura.
  moodHistory: null,
  // Leitura em voz alta em andamento: { key, button, label } ou null.
  speaking: null,
  // Ofensiva: estado salvo, dia em que foi conferida e aviso curto na tela.
  streak: null,
  streakDay: null,
  streakToastTimer: 0,
  // Capítulo aberto agora (para contar a leitura ao chegar no fim) e se o fim está visível.
  chapterReading: null,
  readerEndVisible: false,
  chapterReadTimer: 0,
  // Capítulos lidos (lido do navegador na primeira consulta) e o registro do capítulo aberto,
  // capturado ao abrir (o aviso não muda se a pessoa terminar o capítulo agora).
  readingLog: null,
  chapterReadBefore: null,
  // Sugestão de próximo capítulo não lido e versão que descarta sugestões atrasadas.
  readNoticeTarget: null,
  readNoticeVersion: 0,
  // Tamanho do texto de leitura, em porcentagem (100 = normal).
  textSize: DEFAULT_TEXT_SIZE,
  // Ouvir capítulo: voz, velocidade e opções guardadas, e a leitura em voz alta em andamento.
  listen: {
    settings: normalizeListenSettings(null),
    // active: player aberto; playing: a voz está lendo (false = pausado).
    active: false,
    playing: false,
    // Capítulo que está sendo lido e a fila de falas dele (src/listen.mjs).
    bookId: '',
    chapter: 0,
    bookName: '',
    queue: [],
    index: 0,
    // Número da fala atual: eventos de falas canceladas (pausa, pulo) chegam com número antigo e são ignorados.
    token: 0,
    // Fala em andamento guardada: no Chrome, uma fala sem referência pode ser recolhida e o "fim" nunca chega.
    utterance: null,
    sample: null,
    startedAt: 0,
    lastEventAt: 0,
    quickEnds: 0,
    // true quando a pessoa pulou versículos para a frente neste capítulo (aí vale a regra dos 15 segundos).
    skipped: false,
    // Aviso curto no player ("Abrindo o próximo capítulo…", "A leitura parou…").
    note: '',
    watchdog: 0,
    gapTimer: 0,
    wakeLock: null,
    // true enquanto a própria leitura abre o próximo capítulo (abrir outro capítulo à mão encerra a leitura).
    advancing: false,
    userScrolledAt: 0,
  },
  // Mapa da leitura: resumo desenhado, livro aberto na janela de capítulos e versão que descarta desenhos atrasados.
  map: { summary: null, bookId: null, version: 0 },
  // Troca de aparelho: passo aberto na janela, código ativo deste aparelho e dados recebidos.
  transfer: {
    enabled: false,
    api: null,
    view: 'inicio',
    busy: false,
    // Código gerado aqui: {code, id, expira, situacao}. Fica guardado para a janela reabrir nele.
    active: null,
    // Dados que chegaram de outro aparelho, já conferidos, esperando a confirmação.
    incoming: null,
    pollTimer: 0,
    tickTimer: 0,
    polling: false,
  },
  // Introdução dos livros: conteúdo (null até carregar), carga em andamento, livro da janela e quem a abriu.
  intro: { books: null, promise: null, bookId: null, opener: null },
  // Cópia na nuvem ("Proteger meus dados"). data: estado guardado (src/cloud-backup.mjs).
  cloud: {
    enabled: false,
    api: null,
    // true depois da primeira carga (planos e grupo lidos): antes disso nada é copiado, para nunca
    // mandar por cima uma cópia sem os planos.
    ready: false,
    data: emptyCloudState(),
    // Cadeado (CryptoKey) carregado e para qual endereço.
    key: null,
    keyFor: null,
    // Sem o cadeado neste aparelho (chave de acesso precisa ser usada de novo).
    locked: false,
    // O que o navegador sabe fazer com chave de acesso (passkeySupport).
    support: null,
    view: 'inicio',
    busy: false,
    // Código novo esperando "Ligar a proteção"; codeMode: 'novo' ou 'ver'.
    pendingCode: null,
    codeMode: 'novo',
    // Cópia trazida da nuvem, já conferida, esperando a confirmação.
    incoming: null,
    // Cópia em andamento (uma por vez) e relógios.
    syncing: null,
    timer: 0,
    retryTimer: 0,
    // Outro aparelho mudou a cópia: aplica na próxima hora boa (abrir ou voltar ao app).
    pending: false,
  },
  // Grupo de leitura. data: estado guardado (src/group.mjs); panel: tela aberta na seção dos planos.
  group: {
    enabled: false,
    ready: Promise.resolve(),
    data: emptyGroupState(),
    clients: new Map(),
    panel: null,
    createPlanId: null,
    startChoice: 'amanha',
    startKey: '',
    invite: null,
    busy: false,
    optionBusy: false,
    amenBusy: new Set(),
    justCreated: false,
    problem: null,
    refreshing: null,
    flushing: null,
    lastRefresh: 0,
  },
};

/**
 * Mantém os deslocamentos da leitura sincronizados com os elementos fixos.
 * @returns {void}
 */
function initializeStickyReader() {
  const sidebar = document.querySelector('.sidebar');
  const heading = document.querySelector('.chapter-heading');
  const updateHeights = () => {
    document.documentElement.style.setProperty('--sidebar-height', `${sidebar.getBoundingClientRect().height}px`);
    document.documentElement.style.setProperty('--chapter-heading-height', `${heading.getBoundingClientRect().height}px`);
  };
  updateHeights();
  window.addEventListener('resize', updateHeights);
  if (typeof window.ResizeObserver === 'function') {
    const observer = new window.ResizeObserver(updateHeights);
    observer.observe(sidebar);
    observer.observe(heading);
  } else {
    console.warn('[bible] ResizeObserver indisponível; o posicionamento será atualizado ao redimensionar a janela.');
  }
}

/**
 * Prepara a página "Hoje": data, cumprimento e o versículo do momento (o mesmo da notificação).
 * @returns {Promise<void>}
 */
async function initializeDailyVerse() {
  updateDailyVerse();
  await loadDailyVerses();
}

/**
 * Lê a lista de versículos do dia. Se falhar, tenta de novo quando a pessoa voltar ao app.
 * @returns {Promise<void>}
 */
async function loadDailyVerses() {
  if (state.dailyList || state.dailyLoading) return;
  state.dailyLoading = true;
  try {
    const response = await fetch(DAILY_VERSES_URL);
    if (!response.ok) throw new Error(`A lista de versículos do dia respondeu com erro (${response.status}).`);
    const list = await response.json();
    if (!Array.isArray(list) || list.length === 0) throw new Error('A lista de versículos do dia está vazia.');
    state.dailyList = list;
  } catch (error) {
    console.error('[hoje] Não foi possível carregar o versículo do dia.', error);
  } finally {
    state.dailyLoading = false;
  }
  updateDailyVerse();
  renderMomentCard();
  // Agora dá para saber se o momento de hoje já foi feito (entra na conta do convite).
  renderNotify();
}

/**
 * Data e hora locais no cartão e o cumprimento da página.
 * @param {Date} now Instante atual do dispositivo.
 * @returns {void}
 */
function renderDailyDateTime(now) {
  const time = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', hour12: false }).format(now);
  const date = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).format(now);
  elements.dailyDate.textContent = `${date.charAt(0).toUpperCase()}${date.slice(1)}`;
  elements.dailyDate.dateTime = dateKey(now);
  elements.dailyClock.textContent = time;
  elements.dailyClock.dateTime = time;
  elements.todayHeading.textContent = `${greeting(now)}.`;
}

/**
 * Atualiza o relógio e, na virada do dia, o versículo. Agenda a próxima conferência.
 * @returns {void}
 */
function updateDailyVerse() {
  const now = new Date();
  // Passou da meia-noite com o app aberto: confere a ofensiva do novo dia.
  if (state.streak && dateKey(now) !== state.streakDay) {
    refreshStreak({ announce: true });
  }
  renderDailyDateTime(now);
  const day = dateKey(now);
  if (state.dailyList && day !== state.dailyDay) {
    // Dia novo: marca o versículo de hoje e refaz os próximos com o que se sabe da pessoa.
    changeLearning((learning) => learning);
    const { item, mine } = momentFor(state.learning, state.dailyList, day);
    state.dailyItem = item;
    state.dailyMine = mine;
    state.dailyDay = day;
    state.dailyVerse = momentVerse(item);
    renderMomentCard();
  }
  updateDailyWord();
  window.clearTimeout(state.dailyTimer);
  // Alinha ao minuto do relógio; a troca do dia acontece na primeira conferência depois da meia-noite.
  const nextMinute = 60000 - now.getSeconds() * 1000 - now.getMilliseconds() + 50;
  state.dailyTimer = window.setTimeout(updateDailyVerse, nextMinute);
}

/* ---------- O momento aprende com a pessoa ----------
 * Regras e privacidade em src/moment-learning.mjs. Aqui: ler e guardar neste aparelho, avisar o sw.js da
 * agenda (sem nenhum assunto) e a janela em que a pessoa vê, apaga ou desliga.
 */

/**
 * Lê o que está guardado (outra aba pode ter mudado) ou, se o navegador não guarda, o que está na memória.
 * @returns {object} Estado (normalizeLearning).
 */
function readLearning() {
  if (state.learningUnsaved) return state.learning;
  try {
    return normalizeLearning(JSON.parse(localStorage.getItem(LEARNING_KEY) || 'null'));
  } catch (error) {
    console.warn('[momento] Assuntos guardados ignorados.', error);
    return state.learning;
  }
}

/**
 * Muda o que foi aprendido, refaz a agenda e guarda.
 * @param {(learning: object) => object} change Recebe o estado atual e devolve o novo.
 * @returns {void}
 */
function changeLearning(change) {
  const before = readLearning();
  const changed = change(before);
  const next = state.dailyList ? planAgenda(changed, state.dailyList, dateKey(new Date())) : changed;
  state.learning = next;
  if (next === before) return;
  try {
    localStorage.setItem(LEARNING_KEY, JSON.stringify(next));
    state.learningUnsaved = false;
  } catch (error) {
    console.warn('[momento] O navegador não deixou guardar os assuntos.', error);
    state.learningUnsaved = true;
    return;
  }
  // A notificação lê a agenda no IndexedDB: o versículo de lá e o do app são sempre o mesmo.
  writeDbKey(AGENDA_DB_KEY, notificationAgenda(next));
}

/**
 * Conta um sinal: busca, tema, carinha ou favorito. O texto digitado não é guardado, só o assunto.
 * @param {string[]} subjects Assuntos (chaves de SUBJECTS).
 * @param {number} weight Quanto vale (SIGNAL).
 * @returns {void}
 */
function learnFrom(subjects, weight) {
  if (!subjects?.length) return;
  changeLearning((learning) => (learning.on ? addSignal(learning, subjects, weight, dateKey(new Date())) : learning));
}

/**
 * Busca por palavra: descobre o assunto. A mesma busca repetida em seguida conta uma vez só.
 * @param {string} query Texto da busca.
 * @returns {void}
 */
function learnFromSearch(query) {
  if (query === state.lastLearnedSearch) return;
  state.lastLearnedSearch = query;
  learnFrom(subjectsInText(query), SIGNAL.search);
}

/**
 * Favorito novo: os assuntos do versículo, se ele está na lista do momento, ou os das palavras dele.
 * @param {string} bookId Livro.
 * @param {number} chapter Capítulo.
 * @param {number} number Versículo.
 * @param {string} text Texto.
 * @returns {void}
 */
function learnFromFavorite(bookId, chapter, number, text) {
  const listed = state.dailyList?.find(({ code, end }) => {
    const [itemBook, itemChapter, first] = code.split('.');
    return itemBook === bookId && Number(itemChapter) === chapter && number >= Number(first) && number <= (end ?? Number(first));
  });
  learnFrom(listed ? listed.subjects.slice(0, 2) : subjectsInText(text, 2), SIGNAL.favorite);
}

/** Abre a janela "Como o momento é escolhido". */
function openLearnDialog() {
  renderLearnDialog();
  if (!elements.learnDialog.open) elements.learnDialog.showModal();
}

/**
 * Preenche a janela: ligado ou não e os assuntos percebidos, cada um com o botão de tirar.
 * @returns {void}
 */
function renderLearnDialog() {
  const { on } = state.learning;
  const subjects = strongSubjects(state.learning, dateKey(new Date()));
  elements.learnSwitch.setAttribute('aria-checked', String(on));
  elements.learnState.textContent = on ? 'Ligado' : 'Desligado';
  elements.learnEmpty.hidden = subjects.length > 0;
  elements.learnClear.hidden = Object.keys(state.learning.scores).length === 0;
  elements.learnList.replaceChildren(...subjects.map(({ subject }) => {
    const row = document.createElement('li');
    const name = document.createElement('span');
    name.textContent = SUBJECTS[subject];
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'text-button';
    remove.textContent = 'Tirar';
    remove.setAttribute('aria-label', `Tirar o assunto ${SUBJECTS[subject]}`);
    remove.addEventListener('click', () => {
      changeLearning((learning) => forgetSubject(learning, subject, dateKey(new Date())));
      renderLearnDialog();
      // O botão some junto com a linha: o foco vai para a chave, e não para o começo da página.
      elements.learnSwitch.focus();
    });
    row.append(name, remove);
    return row;
  }));
}

/** Liga os botões da janela "Como o momento é escolhido". */
function bindLearnEvents() {
  elements.momentWhy.addEventListener('click', openLearnDialog);
  elements.learnClose.addEventListener('click', () => elements.learnDialog.close());
  elements.learnSwitch.addEventListener('click', () => {
    changeLearning((learning) => setLearning(learning, !learning.on, dateKey(new Date())));
    renderLearnDialog();
  });
  elements.learnClear.addEventListener('click', () => {
    changeLearning((learning) => forgetSubject(learning, null, dateKey(new Date())));
    state.lastLearnedSearch = '';
    renderLearnDialog();
    elements.learnSwitch.focus();
  });
}

/* ---------- "Palavra do dia" ----------
 * Uma passagem por dia sorteada da Bíblia inteira, sem repetir e com a frase completa (src/daily-word.mjs).
 */

/**
 * Prepara as passagens depois que a Bíblia do aparelho foi lida (não lê o arquivo de novo) e mostra a de hoje.
 * @returns {void}
 */
function prepareDailyWord() {
  if (state.wordPassages) return;
  if (!state.bpmBooks.length) {
    // Sem a Bíblia no aparelho não há sorteio: a linha some, e o resto da página continua.
    elements.todayWord.hidden = true;
    return;
  }
  state.wordPassages = sentencePassages(state.bpmBooks);
  updateDailyWord();
}

/**
 * Passagem de hoje: a guardada ou, em um dia novo, a próxima do sorteio.
 * @returns {void}
 */
function updateDailyWord() {
  const now = new Date();
  const today = dateKey(now);
  if (!state.wordPassages?.length || state.wordDay === today) return;
  let passage;
  try {
    let saved = JSON.parse(localStorage.getItem(DAILY_WORD_KEY) || 'null');
    // Primeira vez nesta versão: o que já saiu no sorteio antigo não volta a sair.
    const old = saved ? null : localStorage.getItem(OLD_DAILY_KEY);
    if (old) saved = migrateOldWord(old);
    const drawn = drawDailyWord(saved, state.wordPassages, today);
    localStorage.setItem(DAILY_WORD_KEY, JSON.stringify(drawn.state));
    // Só depois de guardar o novo: a lista antiga tem os 31 mil versículos e ocupa espaço.
    if (old) localStorage.removeItem(OLD_DAILY_KEY);
    passage = drawn.passage;
  } catch (error) {
    console.warn('[palavra] O navegador não deixou guardar o sorteio; vale só para hoje.', error);
    passage = dailyWordWithoutStorage(state.wordPassages, now);
  }
  state.wordDay = today;
  state.word = wordVerse(passage);
  renderDailyWord();
}

/**
 * Lê o sorteio da versão anterior do app.
 * @param {string} raw Texto guardado.
 * @returns {object|null} Estado no formato novo.
 */
function migrateOldWord(raw) {
  try {
    const keys = state.bpmBooks.flatMap((book) => book.chapters.flatMap(({ chapter, verses }) => verses.map(({ number }) => makeVerseKey(book.id, chapter, number))));
    return migrateOldDraw(JSON.parse(raw), state.wordPassages, keys, Math.floor(Math.random() * 2 ** 31));
  } catch (error) {
    console.warn('[palavra] Sorteio antigo ignorado.', error);
    return null;
  }
}

/** Linha da página "Hoje" e o trecho que ela abre. */
function renderDailyWord() {
  const reference = verseReference(state.word);
  elements.todayWord.disabled = false;
  elements.todayWordText.textContent = `${reference} · sorteada da Bíblia inteira`;
  elements.wordText.textContent = quoteVerse(state.word.text);
  elements.wordReference.textContent = `${reference} · BPM`;
  renderPassageFavorite(elements.wordFavorite, state.word, 'a palavra do dia');
}

/**
 * Referência na tela: "Mateus 26:6–7".
 * @param {{bookName: string, chapter: number, number: number, endNumber?: number}} verse Versículo ou trecho.
 * @returns {string} Referência.
 */
function verseReference({ bookName, chapter, number, endNumber }) {
  return `${bookName} ${chapter}:${number}${endNumber ? `–${endNumber}` : ''}`;
}

/**
 * Texto entre aspas. Se ele já traz uma fala entre aspas, fica como está (aspas dentro de aspas confundem).
 * @param {string} text Texto.
 * @returns {string} Texto com aspas.
 */
function quoteVerse(text) {
  const tidy = tidyVerse(text);
  return /[“‘]/.test(tidy) ? tidy : `“${tidy}”`;
}

/** Abre o estudo por IA do trecho, a partir do versículo principal (o mais longo dele). */
function openPassageStudy({ bookId, bookName, chapter, verses }) {
  const verse = verses.reduce((longest, item) => (item.text.length > longest.text.length ? item : longest));
  openStudy({ bookId, bookName, chapter, verse });
}

/** Liga a linha e os botões da Palavra do dia. */
function bindWordEvents() {
  elements.todayWord.addEventListener('click', () => {
    elements.wordPanel.hidden = !elements.wordPanel.hidden;
    elements.todayWord.setAttribute('aria-expanded', String(!elements.wordPanel.hidden));
  });
  elements.wordRead.addEventListener('click', () => openDailyChapter(state.word));
  elements.wordFavorite.addEventListener('click', () => toggleFavoritePassage(state.word));
  elements.wordShare.addEventListener('click', () => shareVerse(state.word));
  elements.wordStudy.addEventListener('click', () => openPassageStudy(state.word));
}

/* ---------- "Seu momento de hoje" ----------
 * Cinco passos em volta do versículo do dia (regras e textos em src/moment.mjs), um por tela.
 * Não usa IA nem internet. O "Amém" conta o dia na ofensiva, mas não marca capítulo como lido:
 * o trecho é só uma parte dele.
 */

/**
 * Andamento de hoje.
 * @returns {{day: string, code: string, step: string, done: boolean}} Andamento.
 */
function getMomentProgress() {
  const day = dateKey(new Date());
  const code = state.dailyItem?.code ?? '';
  let saved = state.momentProgress;
  try {
    saved = JSON.parse(localStorage.getItem(MOMENT_STORAGE_KEY) || 'null') ?? saved;
  } catch (error) {
    console.warn('[momento] Andamento guardado ignorado.', error);
  }
  return readMoment(saved, day, code);
}

/**
 * Guarda o andamento de hoje. Depois do "Amém", rever o momento não desfaz o "feito".
 * @param {{step?: string, done?: boolean}} change O que mudou.
 * @returns {void}
 */
function saveMomentProgress(change) {
  // Passou da meia-noite com o momento aberto: ele é de ontem, e o convite de hoje continua valendo.
  if (state.moment && state.moment.item !== state.dailyItem) return;
  const progress = getMomentProgress();
  state.momentProgress = { ...progress, ...change, done: progress.done || change.done === true };
  try {
    localStorage.setItem(MOMENT_STORAGE_KEY, JSON.stringify(state.momentProgress));
  } catch (error) {
    console.warn('[momento] O navegador não deixou guardar o andamento.', error);
  }
}

/**
 * Cartão da página "Hoje": o convite ou, depois do "Amém", o versículo do dia com os botões.
 * @returns {void}
 */
function renderMomentCard() {
  if (!state.dailyItem) {
    elements.momentStart.disabled = true;
    if (!state.dailyLoading) {
      elements.momentIntro.textContent = 'Não foi possível abrir o momento agora. Confira a internet e volte ao app. A leitura da Bíblia continua funcionando.';
      setMomentPhotos(elements.momentCard, '');
    }
    return;
  }
  setMomentPhotos(elements.momentCard, state.dailyItem.theme);
  const { done, step } = getMomentProgress();
  elements.momentCard.classList.toggle('is-done', done);
  elements.dailyTitle.textContent = done ? 'Você esteve com a Palavra hoje.' : 'Seu momento de hoje';
  elements.momentIntro.hidden = done;
  elements.momentIntro.textContent = 'Um versículo, uma palavra para você e uma oração. Leva 5\u00a0minutos.';
  elements.momentStart.hidden = done;
  elements.momentStart.disabled = false;
  elements.momentStart.textContent = step === MOMENT_STEPS[0] ? 'Começar' : 'Continuar de onde parei';
  elements.momentDone.hidden = !done;
  elements.dailyText.textContent = quoteVerse(state.dailyVerse.text);
  elements.dailyReference.textContent = `${state.dailyItem.reference} · BPM`;
  elements.momentWhy.hidden = false;
  elements.momentWhy.textContent = state.dailyMine ? 'Escolhido pelos assuntos que você procura' : 'Como o momento é escolhido';
  renderDailyFavorite();
}

/**
 * Abre o momento: preenche os cinco passos e mostra onde a pessoa parou (ou o começo).
 * @returns {void}
 */
function openMoment() {
  const item = state.dailyItem;
  if (!item) return;
  const { step, done } = getMomentProgress();
  const verse = momentVerse(item);
  // Convite, pergunta, oração e bênção do tema; mudam cada vez que o tema volta.
  const { breath, question, hint, prayer, blessing } = momentTexts(item.theme, themeTurn(state.learning, state.dailyList, item, state.dailyDay));
  state.moment = { item, verse, word: item.word, prayer, step, noteFailed: false };

  setMomentPhotos(elements.momentDialog, item.theme);
  elements.momentBreath.textContent = breath;
  elements.momentVerse.textContent = tidyVerse(item.text);
  elements.momentVerse.classList.toggle('is-long', item.text.length > 130);
  elements.momentReference.textContent = item.reference;
  elements.momentPassageTitle.textContent = passageReference(item);
  elements.momentContext.textContent = item.context;
  elements.momentPassage.replaceChildren(...item.passage.map(({ number, text }) => {
    const line = document.createElement('p');
    // O versículo do dia fica destacado no meio do trecho.
    line.className = number >= verse.number && number <= (verse.endNumber ?? verse.number) ? 'moment-line is-daily' : 'moment-line';
    const mark = document.createElement('span');
    mark.className = 'moment-line-number';
    mark.textContent = String(number);
    line.append(mark, ` ${text.replace(/\s+([,.;:!?])/g, '$1')}`);
    return line;
  }));
  elements.momentWord.textContent = item.word;
  elements.momentQuestion.textContent = question;
  elements.momentHint.textContent = hint;
  elements.momentNote.value = state.notes[makeVerseKey(verse.bookId, verse.chapter, verse.number)] ?? '';
  elements.momentNoteInfo.textContent = `Fica junto das suas anotações, em ${item.reference}.`;
  elements.momentPrayer.replaceChildren(...prayer.map((text) => {
    const line = document.createElement('p');
    line.textContent = text;
    return line;
  }));
  elements.momentBlessing.textContent = blessing;
  elements.momentShareVerse.textContent = quoteVerse(item.text);
  for (const [button, subject, idleText] of [
    [elements.momentPassageListen, passageReference(item), 'Ouvir'],
    [elements.momentWordListen, 'a palavra para você', 'Ouvir'],
    [elements.momentPrayerListen, 'a oração', 'Ouvir a oração'],
  ]) {
    button.hidden = !speech;
    setListenButton(button, false, subject, idleText);
  }
  if (!elements.momentDialog.open) elements.momentDialog.showModal();
  // Revendo depois do "Amém": começa do começo.
  showMomentStep(done ? MOMENT_STEPS[0] : step);
}

/**
 * Mostra um passo e ajusta o topo e os botões de baixo.
 * @param {string} step Passo (MOMENT_STEPS).
 * @returns {void}
 */
function showMomentStep(step) {
  const index = MOMENT_STEPS.indexOf(step);
  const last = step === 'amem';
  stopSpeaking();
  state.moment.step = step;
  elements.momentDialog.dataset.step = step;
  for (const section of elements.momentBody.querySelectorAll('.moment-step')) {
    section.hidden = section.dataset.step !== step;
  }
  elements.momentProgress.setAttribute('aria-label', `Passo ${index + 1} de ${MOMENT_STEPS.length}`);
  [...elements.momentProgress.children].forEach((mark, position) => {
    mark.classList.toggle('is-done', position <= index);
  });
  // No primeiro passo e no "Amém" não há para onde voltar.
  elements.momentBack.disabled = index === 0 || last;
  elements.momentNext.textContent = step === 'ore' ? 'Amém' : last ? 'Até amanhã' : 'Continuar';
  elements.momentMore.hidden = !last;
  elements.momentBody.scrollTop = 0;
  if (!last) saveMomentProgress({ step });
  // O leitor de tela anuncia o título do passo; a tecla Tab segue dali.
  elements.momentBody.querySelector(`.moment-step[data-step="${step}"] h2`)?.focus({ preventScroll: true });
}

/**
 * Botão principal: guarda a anotação, conta o dia no "Amém" e vai para o passo seguinte.
 * @returns {void}
 */
function advanceMoment() {
  const { step } = state.moment;
  if (step === 'amem') {
    elements.momentDialog.close();
    return;
  }
  if (step === 'pense' && !saveMomentNote() && !state.moment.noteFailed) {
    // Avisa uma vez, com o texto ainda na tela para a pessoa copiar; tocar de novo segue em frente.
    state.moment.noteFailed = true;
    elements.momentNoteInfo.textContent = 'O navegador não deixou guardar a anotação. Copie o texto, se quiser, e toque em Continuar.';
    return;
  }
  if (step === 'ore') finishMoment();
  showMomentStep(moveStep(step, 1));
}

/**
 * Guarda a anotação do passo "Pense" no versículo do dia, junto das outras anotações.
 * @returns {boolean} false só quando o navegador não deixou guardar.
 */
function saveMomentNote() {
  if (!state.moment) return true;
  const { bookId, chapter, number } = state.moment.verse;
  const key = makeVerseKey(bookId, chapter, number);
  const text = elements.momentNote.value.trim();
  return text === (state.notes[key] ?? '') || storeNote(key, text);
}

/**
 * "Amém": o dia está feito. Conta na ofensiva e prepara a última tela.
 * @returns {void}
 */
function finishMoment() {
  saveMomentProgress({ step: MOMENT_STEPS[0], done: true });
  registerStreakReading({ quiet: true });
  const summary = summarizeStreak(state.streak, state.streakDay);
  elements.momentStreakTitle.textContent = summary.current === 1
    ? 'Primeiro dia. Que bom começar!'
    : `${summary.current} dias seguidos`;
  elements.momentStreakWeek.replaceChildren(...createStreakWeek(summary));
  renderMomentCard();
  // Quem terminou um momento já pode receber o convite da notificação diária.
  renderNotify();
}

/**
 * "Quero ler mais": a leitura de hoje do plano, se ainda falta, ou o capítulo do versículo do dia.
 * @returns {Promise<void>}
 */
async function readMoreAfterMoment() {
  const { bookId, chapter, number } = state.moment.verse;
  elements.momentDialog.close();
  const status = state.plans.loaded ? planStatus(state.plans.data, state.plans.list, planToday()) : null;
  if (['start', 'today', 'welcome-back'].includes(status?.mood)) {
    await openPlanReading();
  } else {
    await openDailyChapter({ bookId, chapter, number });
  }
}

/**
 * Abre no leitor o capítulo do versículo do dia.
 * @param {{bookId: string, chapter: number, number: number}} verse Versículo.
 * @returns {Promise<void>}
 */
async function openDailyChapter({ bookId, chapter, number }) {
  if (!state.books.some(({ id }) => id === bookId)) {
    showStatus('Não foi possível abrir o capítulo. Verifique sua conexão e atualize a página.', true);
    return;
  }
  await openVerse(bookId, chapter, number);
}

/**
 * Liga os botões da página "Hoje" e da janela do momento.
 * @returns {void}
 */
function bindTodayEvents() {
  bindLearnEvents();
  bindWordEvents();
  elements.momentStart.addEventListener('click', openMoment);
  elements.momentAgain.addEventListener('click', openMoment);
  elements.momentNext.addEventListener('click', advanceMoment);
  elements.momentBack.addEventListener('click', () => {
    if (state.moment.step === 'pense') saveMomentNote();
    showMomentStep(moveStep(state.moment.step, -1));
  });
  elements.momentClose.addEventListener('click', () => elements.momentDialog.close());
  elements.momentMore.addEventListener('click', readMoreAfterMoment);
  // Fechar pelo X, pela tecla Esc ou pelo botão "voltar" do celular: nada do que foi escrito se perde.
  elements.momentDialog.addEventListener('close', () => {
    stopSpeaking();
    saveMomentNote();
    state.moment = null;
    renderMomentCard();
  });
  elements.momentPassageListen.addEventListener('click', () => {
    const { item } = state.moment;
    const reference = passageReference(item);
    const text = item.passage.map((line) => tidyVerse(line.text)).join(' ');
    toggleSpeech('momento:trecho', text, elements.momentPassageListen, reference);
  });
  elements.momentWordListen.addEventListener('click', () => {
    toggleSpeech('momento:palavra', state.moment.word, elements.momentWordListen, 'a palavra para você');
  });
  elements.momentPrayerListen.addEventListener('click', () => {
    toggleSpeech('momento:oracao', state.moment.prayer.join(' '), elements.momentPrayerListen, 'a oração', 'Ouvir a oração');
  });
  elements.momentShare.addEventListener('click', () => {
    shareVerse({ ...state.moment.verse, dailySharedAt: new Date() });
  });

  // Atalhos.
  elements.todayContinue.addEventListener('click', () => openReaderFromMenu());
  elements.todayPlan.addEventListener('click', () => {
    const status = planStatus(state.plans.data, state.plans.list, planToday());
    if (['start', 'today', 'welcome-back'].includes(status?.mood)) openPlanReading();
    else if (status) showPlanDetail(status.plan.id);
  });
  elements.todayGroup.addEventListener('click', openGroupView);
  elements.todayMood.addEventListener('click', () => {
    elements.moodCheck.hidden = !elements.moodCheck.hidden;
    elements.todayMood.setAttribute('aria-expanded', String(!elements.moodCheck.hidden));
  });
  elements.todaySearch.addEventListener('click', () => {
    activateView('reader');
    window.scrollTo({ top: 0, behavior: 'instant' });
    elements.searchInput.focus();
  });
  // O nome do app, no topo, volta para "Hoje".
  elements.brandLink.addEventListener('click', (event) => {
    event.preventDefault();
    openViewFromMenu('today');
  });
}

/**
 * Troca de página pelo menu: a leitura volta ao ponto em que estava; as outras abrem do começo.
 * @param {string} view Página.
 * @returns {void}
 */
function openViewFromMenu(view) {
  if (state.activeView === 'reader') state.readerScroll = window.scrollY;
  activateView(view);
  // 'instant': trocar de página não é rolar a tela (o CSS deixa as outras rolagens suaves).
  window.scrollTo({ top: view === 'reader' ? state.readerScroll : 0, behavior: 'instant' });
}

/** Atalho "Continuar a leitura": o mesmo que "Ler a Bíblia" no menu. */
function openReaderFromMenu() {
  openViewFromMenu('reader');
}

/**
 * Atalho da leitura: "Continuar a leitura · Você parou em Salmos 23" ou, para quem chegou agora, "Ler a Bíblia".
 * @returns {void}
 */
function renderTodayContinue() {
  if (!state.currentBookId) return;
  const place = `${getBookName(state.currentBookId)} ${state.currentChapter}`;
  const started = Object.keys(getReadingLog().chapters ?? {}).length > 0 || place !== `${getBookName('GEN')} 1`;
  elements.todayContinueTitle.textContent = started ? 'Continuar a leitura' : 'Ler a Bíblia';
  elements.todayContinueText.textContent = started ? `Você parou em ${place}` : `Comece por ${place}`;
}

/**
 * Atalhos do plano em andamento e do grupo dele. Sem plano (ou com ele terminado em outro dia), somem.
 * Nunca fala em atraso.
 * @returns {void}
 */
function renderTodayPlan() {
  const status = state.plans.loaded ? planStatus(state.plans.data, state.plans.list, planToday()) : null;
  const finishedLongAgo = status?.finished && status.progress.lastDoneDate !== planToday();
  elements.todayPlan.hidden = !status || Boolean(finishedLongAgo);
  const group = elements.todayPlan.hidden ? null : planGroupInfo(status.plan);
  elements.todayGroup.hidden = !group;
  if (elements.todayPlan.hidden) return;
  if (group) {
    elements.todayGroupTitle.textContent = `Grupo ${group.name}`;
    elements.todayGroupText.textContent = group.today || 'Ver quem está lendo com você';
  }
  const { plan, progress, day, dayNumber, mood } = status;
  const texts = {
    waiting: () => `Começa em ${formatPlanDate(progress.startsOn)}`,
    finished: () => 'Concluído ✓',
    'today-done': () => 'Leitura de hoje feita ✓',
    'welcome-back': () => `Você parou no Dia ${dayNumber}. Sem pressa, é só continuar.`,
  };
  elements.todayPlanTitle.textContent = plan.title;
  elements.todayPlanText.textContent = texts[mood]?.() ?? `Dia ${dayNumber} · ${day.label} · ${day.minutes} min`;
}

/**
 * Sincroniza os botões de favoritar da página "Hoje" com os favoritos guardados.
 * @returns {void}
 */
function renderDailyFavorite() {
  if (state.dailyVerse) renderPassageFavorite(elements.dailyFavorite, state.dailyVerse, 'o versículo do dia');
  if (state.word) renderPassageFavorite(elements.wordFavorite, state.word, 'a palavra do dia');
}

/**
 * Botão de favoritar de um trecho.
 * @param {HTMLButtonElement} button Botão.
 * @param {object} passage Trecho.
 * @param {string} name Como o leitor de tela chama o trecho.
 * @returns {void}
 */
function renderPassageFavorite(button, passage, name) {
  const saved = isPassageFavorite(state.favorites, passage);
  button.textContent = saved ? '♥ Favoritado' : '♡ Favoritar';
  button.setAttribute('aria-pressed', String(saved));
  button.setAttribute('aria-label', saved ? `Remover ${name} dos favoritos` : `Adicionar ${name} aos favoritos`);
}

/* ---------- Fotos ---------- */

/**
 * Põe uma foto no fundo de um elemento, por uma variável do CSS. Se ela não abrir (sem internet e nunca vista
 * neste aparelho), entra a de reserva, que já vem na instalação.
 * @param {HTMLElement} element Elemento.
 * @param {string} property Variável do CSS.
 * @param {string} path Caminho da foto.
 * @param {string} fallback Caminho da foto de reserva.
 * @returns {void}
 */
function setPhoto(element, property, path, fallback) {
  const { style } = element;
  if (typeof style?.setProperty !== 'function') return;
  // Endereço completo: dentro do styles.css, um caminho relativo valeria a partir de outro lugar.
  const css = (file) => `url("${new URL(file, document.baseURI).href}")`;
  const wanted = css(path);
  if (style.getPropertyValue(property) === wanted) return;
  style.setProperty(property, wanted);
  if (typeof globalThis.Image !== 'function') return;
  const probe = new globalThis.Image();
  probe.addEventListener('error', () => {
    // Só se ela ainda for a pedida: a pessoa pode ter aberto outro texto enquanto isso.
    if (style.getPropertyValue(property) === wanted) style.setProperty(property, css(fallback));
  });
  probe.src = path;
}

/**
 * Fotos do "Seu momento de hoje", que mudam com o tema do versículo (MOMENT_PHOTOS, em src/moment.mjs).
 * @param {HTMLElement} element Cartão da página "Hoje" ou janela do momento.
 * @param {string} theme Tema do versículo.
 * @returns {void}
 */
function setMomentPhotos(element, theme) {
  const [photo, prayerPhoto] = MOMENT_PHOTOS[theme] ?? [];
  setPhoto(element, '--moment-photo', photo ? photoPath(photo) : FALLBACK_PHOTO, FALLBACK_PHOTO);
  // A da oração só faz falta com a janela aberta.
  if (prayerPhoto && element === elements.momentDialog) {
    setPhoto(element, '--moment-prayer-photo', photoPath(prayerPhoto), FALLBACK_PHOTO);
  }
}

/* ---------- Devocionais ----------
 * Textos para ler com calma: a página com os cartões, a leitura em tela cheia e a direção que vai para a página
 * "Hoje". Regras em src/devotionals.mjs; textos, versículos e fotos em data/devocionais.json, que só é lido quando a
 * pessoa abre a página ou um link, ou quando ela já leu algum e a página "Hoje" mostra o próximo. Os cartões mostram 12
 * textos, um por momento; quando a pessoa termina os 12, todos mudam juntos. Não usa IA nem internet. O "Amém" conta o
 * dia na ofensiva, como no momento, mas não marca o capítulo como lido: a passagem é só uma parte dele.
 */

/**
 * O que a pessoa leu, guardou e escolheu (outra aba pode ter mudado) ou, se o navegador não guarda, o da memória.
 * @returns {object} Estado (normalizeDevotionals).
 */
function readDevotionalState() {
  if (state.devotional.unsaved) return state.devotional.mine;
  try {
    return normalizeDevotionals(JSON.parse(localStorage.getItem(DEVOTIONALS_STORAGE_KEY) || 'null'));
  } catch (error) {
    console.warn('[devocional] Andamento guardado ignorado.', error);
    return state.devotional.mine;
  }
}

/**
 * Muda o que está guardado e atualiza a página "Hoje".
 * @param {(mine: object) => object} change Recebe o estado atual e devolve o novo.
 * @returns {void}
 */
function changeDevotionals(change) {
  const before = readDevotionalState();
  const next = change(before);
  state.devotional.mine = next;
  if (next !== before) {
    try {
      localStorage.setItem(DEVOTIONALS_STORAGE_KEY, JSON.stringify(next));
      state.devotional.unsaved = false;
    } catch (error) {
      // Navegador sem espaço ou em modo privado: vale até fechar a página.
      console.warn('[devocional] O navegador não deixou guardar.', error);
      state.devotional.unsaved = true;
    }
  }
  renderDevotionalStep();
}

/**
 * Lê o arquivo dos devocionais uma vez. Se falhar, o próximo pedido tenta de novo.
 * @returns {Promise<{situations: Array<object>, photos: object, items: Array<object>}>} Devocionais.
 */
function loadDevotionals() {
  const { devotional } = state;
  devotional.loading ??= (async () => {
    const response = await fetch(DEVOTIONALS_URL);
    if (!response.ok) throw new Error(`O arquivo dos devocionais respondeu com erro (${response.status}).`);
    devotional.data = readDevotionals(await response.json());
    return devotional.data;
  })().catch((error) => {
    devotional.loading = null;
    throw error;
  });
  return devotional.loading;
}

/**
 * Página "Devocionais": abre o arquivo na primeira visita e mostra os cartões ou a lista.
 * @returns {Promise<void>}
 */
async function renderDevotionalView() {
  changeDevotionals((mine) => openDevotionals(mine));
  if (!state.devotional.data) {
    showDevotionalNotice('Abrindo os devocionais...');
    try {
      await loadDevotionals();
    } catch (error) {
      console.error('[devocional] Não foi possível abrir a lista.', error);
      showDevotionalNotice('Não foi possível abrir os devocionais agora. Confira a internet e toque em Devocionais de novo.');
      return;
    }
  }
  elements.devotionalStatus.hidden = true;
  renderDevotionalLists();
}

/**
 * Aviso da página "Devocionais". Fica nela, e não no topo do app, porque a abertura do primeiro capítulo limpa o do
 * topo. Fora dela (página "Hoje"), usa o do topo.
 * @param {string} message Aviso.
 * @returns {void}
 */
function showDevotionalNotice(message) {
  if (state.activeView !== 'devotional') {
    showStatus(message, true);
    return;
  }
  elements.devotionalStatus.hidden = false;
  elements.devotionalStatus.textContent = message;
}

/**
 * Mostra a aba escolhida: cartões por momento, lista pela Bíblia ou os guardados.
 * @returns {void}
 */
function renderDevotionalLists() {
  const { data, mine } = state.devotional;
  if (!data) return;
  const saved = mine.saved.map((id) => data.items.find((item) => item.id === id)).filter(Boolean);
  // Tirou o último guardado: a aba some e a página volta para o começo.
  if (state.devotional.tab === 'guardados' && !saved.length) state.devotional.tab = 'momento';
  const { tab } = state.devotional;
  for (const button of elements.devotionalTabs.querySelectorAll('button')) {
    const name = button.dataset.devotionalTab;
    button.hidden = name === 'guardados' && !saved.length;
    button.setAttribute('aria-pressed', String(name === tab));
  }
  elements.devotionalIntro.textContent = devotionalIntro(data, mine, tab);
  elements.devotionalMoments.hidden = tab !== 'momento';
  elements.devotionalLists.hidden = tab === 'momento';
  if (tab === 'momento') {
    elements.devotionalGrid.replaceChildren(...situationCards(data, mine).map(createDevotionalCard));
    return;
  }
  // Os guardados não levam título: a aba já diz o que são.
  const groups = tab === 'guardados' ? [{ name: '', items: saved }] : devotionalsByTestament(shownDevotionals(data.items, mine));
  elements.devotionalLists.replaceChildren(...groups.map((group) => {
    const section = document.createElement('section');
    const list = mapElement('ul', 'devotional-list');
    list.append(...group.items.map(createDevotionalRow));
    section.append(...(group.name ? [mapElement('h2', 'devotional-subtitle', group.name)] : []), list);
    return section;
  }));
}

/**
 * Miniatura de uma foto (vem na instalação, então aparece sem internet).
 * @param {string} name Foto.
 * @returns {HTMLImageElement} Imagem, só de enfeite: o nome do cartão já diz do que se trata.
 */
function createDevotionalThumb(name) {
  const image = document.createElement('img');
  image.alt = '';
  image.width = 480;
  image.height = 320;
  image.decoding = 'async';
  image.src = photoPath(name, 'mini');
  return image;
}

/**
 * Título que não quebra a linha no hífen ("Levante-se"): o sinal invisível depois dele segura a palavra inteira.
 * @param {string} title Título.
 * @returns {string} Título para um cartão estreito.
 */
function keepHyphens(title) {
  return title.replaceAll('-', '-\u2060');
}

/**
 * Aviso de um cartão ou de uma linha: "✓ Lido", "Novo" ou nenhum.
 * @param {string} className Classe.
 * @param {{read: boolean, isNew: boolean}} mark O que avisar.
 * @returns {HTMLSpanElement[]} O aviso, ou nada.
 */
function createDevotionalMark(className, { read, isNew }) {
  if (!read && !isNew) return [];
  return [mapElement('span', `${className} ${read ? 'is-read' : 'is-new'}`, read ? '✓ Lido' : 'Novo')];
}

/**
 * Cartão de uma situação: a foto e o título do texto dela, com "✓ Lido" ou, quando ele acabou de entrar, "Novo".
 * @param {{id: string, name: string, next: object, isNew: boolean, read: boolean}} card Cartão (situationCards).
 * @returns {HTMLLIElement} Item da grade.
 */
function createDevotionalCard({ id, name, next, isNew, read }) {
  const line = document.createElement('li');
  const button = mapElement('button', 'devotional-card');
  button.type = 'button';
  button.dataset.situation = id;
  button.setAttribute('aria-haspopup', 'dialog');
  const copy = mapElement('span', 'devotional-card-copy');
  copy.append(mapElement('span', 'devotional-card-name', name), mapElement('span', 'devotional-card-title', keepHyphens(next.title)));
  button.append(createDevotionalThumb(next.photo), copy, ...createDevotionalMark('devotional-card-mark', { read, isNew }));
  button.addEventListener('click', () => openDevotional(next.id));
  line.append(button);
  return line;
}

/**
 * Linha das listas "Pela Bíblia" e "Guardados".
 * @param {object} item Devocional.
 * @returns {HTMLLIElement} Item da lista.
 */
function createDevotionalRow(item) {
  const { data, mine } = state.devotional;
  const line = document.createElement('li');
  const button = mapElement('button', 'devotional-row');
  button.type = 'button';
  button.dataset.devotional = item.id;
  button.setAttribute('aria-haspopup', 'dialog');
  const copy = mapElement('span', 'devotional-row-copy');
  copy.append(mapElement('span', 'devotional-row-title', keepHyphens(item.title)), mapElement('span', 'devotional-row-reference', item.reference));
  button.append(
    createDevotionalThumb(item.photo),
    copy,
    ...createDevotionalMark('devotional-row-mark', { read: Boolean(mine.read[item.id]), isNew: isNewDevotional(data.items, mine, item) }),
  );
  button.addEventListener('click', () => openDevotional(item.id));
  line.append(button);
  return line;
}

/**
 * Abre um devocional em tela cheia, do começo.
 * @param {string} id Devocional.
 * @returns {Promise<void>}
 */
async function openDevotional(id) {
  let data;
  try {
    data = await loadDevotionals();
  } catch (error) {
    console.error('[devocional] Não foi possível abrir o texto.', error);
    showDevotionalNotice('Não foi possível abrir o devocional agora. Confira a internet e tente de novo.');
    return;
  }
  const item = data.items.find((entry) => entry.id === id);
  if (!item) {
    showDevotionalNotice('Este devocional não está mais no app. Escolha outro em Devocionais.');
    return;
  }
  elements.devotionalStatus.hidden = true;
  // Pelo cartão do próximo, um texto abre por cima do outro: a voz do anterior para aqui.
  stopDevotionalVoice();
  changeDevotionals((mine) => openDevotionals(mine));
  const open = { item, passage: item.passage, version: DEFAULT_VERSION, whole: false };
  state.devotional.open = open;
  fillDevotional(data, open);
  if (!elements.devotionalDialog.open) elements.devotionalDialog.showModal();
  elements.devotionalScroll.scrollTop = 0;
  updateDevotionalBar();
  // O leitor de tela começa pelo título; a tecla Tab segue dali.
  elements.devotionalTitle.focus({ preventScroll: true });

  // A passagem abre na hora com a BPM, que vem no arquivo, e passa para a versão que a pessoa lê.
  if (state.version === DEFAULT_VERSION) return;
  const { version } = state;
  try {
    const verses = await readChapterVerses({ bookId: item.bookId, chapter: item.chapter, version });
    const passage = verses.filter(({ number }) => number >= item.start && number <= item.end);
    if (state.devotional.open !== open || !passage.length) return;
    open.passage = passage;
    open.version = version;
    renderDevotionalPassage();
  } catch (error) {
    console.info('[devocional] A versão escolhida não abriu; a passagem fica na BPM.', error);
  }
}

/**
 * Preenche a tela de leitura.
 * @param {{situations: Array<object>, photos: object}} data Devocionais.
 * @param {{item: object}} open Devocional aberto.
 * @returns {void}
 */
function fillDevotional({ situations, photos }, { item }) {
  const paragraphs = (texts, part) => texts.map((text, index) => {
    const line = mapElement('p', '', text);
    line.dataset.part = `${part}-${index}`;
    return line;
  });
  // A miniatura já está no aparelho; a foto grande entra por cima quando chega.
  setPhoto(elements.devotionalHero, '--devotional-mini', photoPath(item.photo, 'mini'), FALLBACK_PHOTO);
  setPhoto(elements.devotionalPrayer, '--devotional-prayer-photo', photoPath(item.prayerPhoto), photoPath(item.photo, 'mini'));
  elements.devotionalPhoto.classList.remove('is-loaded');
  elements.devotionalPhoto.src = photoPath(item.photo);
  // Já estava aberta: o navegador pode não avisar de novo que ela carregou.
  if (elements.devotionalPhoto.complete && elements.devotionalPhoto.naturalWidth > 0) elements.devotionalPhoto.classList.add('is-loaded');

  elements.devotionalKicker.textContent = situations.find(({ id }) => id === item.situation).name;
  elements.devotionalTitle.textContent = item.title;
  elements.devotionalBarTitle.textContent = item.title;
  elements.devotionalMeta.textContent = `${item.reference} · ${item.minutes} min`;
  elements.devotionalListen.hidden = !speech;
  renderDevotionalPassage();
  elements.devotionalText.replaceChildren(...paragraphs(item.text, 'texto'));
  elements.devotionalStepText.replaceChildren(...paragraphs(item.step, 'direcao'));
  elements.devotionalPrayerText.replaceChildren(...paragraphs(item.prayer, 'oracao'));
  elements.devotionalAmen.hidden = false;
  elements.devotionalAfter.hidden = true;
  elements.devotionalSendNote.hidden = true;
  const whole = !item.reference.includes(':');
  elements.devotionalChapter.textContent = `Ler ${item.bookName} ${item.chapter} ${whole ? 'na Bíblia' : 'inteiro'}`;
  elements.devotionalCredit.replaceChildren(
    'Foto de abertura: ', ...createPhotoCredit(photos[item.photo]),
    '. Foto da oração: ', ...createPhotoCredit(photos[item.prayerPhoto]), '.',
  );
  renderDevotionalSaved();
  renderDevotionalChoice();
  renderDevotionalVoice();
}

/**
 * Crédito de uma foto: autor e licença, com os links. A CC BY-SA pede os dois e o aviso de que ela foi mudada.
 * @param {{author: string|null, license: string, licenseUrl: string|null, url: string}} photo Foto.
 * @returns {Array<string|HTMLElement>} Pedaços da frase.
 */
function createPhotoCredit(photo) {
  const link = (text, href) => {
    const anchor = mapElement('a', '', text);
    anchor.href = href;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    return anchor;
  };
  const license = photo.licenseUrl ? link(photo.license, photo.licenseUrl) : photo.license;
  return [link(photo.author ?? 'acervo Budgie Backgrounds', photo.url), ' (', license, /^CC BY/.test(photo.license) ? ', com corte)' : ')'];
}

/**
 * Passagem na tela: o trecho escolhido ou ela inteira, na versão aberta.
 * @returns {void}
 */
function renderDevotionalPassage() {
  const { item, passage, version, whole } = state.devotional.open;
  elements.devotionalVerses.replaceChildren(...shownVerses(item, passage, whole).map(({ number, text }) => {
    const line = document.createElement('p');
    line.dataset.part = `verso-${number}`;
    line.append(mapElement('span', 'devotional-verse-number', String(number)), ` ${text.replace(/\s+([,.;:!?])/g, '$1')}`);
    return line;
  }));
  elements.devotionalWhole.hidden = showsWholePassage(item);
  elements.devotionalWhole.textContent = whole ? 'Mostrar só o trecho' : 'Ler a passagem inteira';
  elements.devotionalWhole.setAttribute('aria-expanded', String(whole));
  elements.devotionalVersion.textContent = versionOf(version).sigla;
}

/** Coração do topo: guardado ou não. */
function renderDevotionalSaved() {
  const saved = state.devotional.mine.saved.includes(state.devotional.open.item.id);
  elements.devotionalSave.setAttribute('aria-pressed', String(saved));
  elements.devotionalSave.setAttribute('aria-label', saved ? 'Tirar dos guardados' : 'Guardar este devocional');
}

/** Botão "Quero fazer isto": mostra se a direção já está na página "Hoje". */
function renderDevotionalChoice() {
  const chosen = state.devotional.mine.step?.id === state.devotional.open.item.id;
  elements.devotionalStepChoose.setAttribute('aria-pressed', String(chosen));
  elements.devotionalStepChoose.textContent = chosen ? '✓ Está na sua página Hoje' : 'Quero fazer isto';
}

/**
 * Barra de cima: transparente sobre a foto e firme, com o título, quando a leitura passa dela.
 * @returns {void}
 */
function updateDevotionalBar() {
  const passed = elements.devotionalScroll.scrollTop > elements.devotionalHero.offsetHeight - elements.devotionalBar.offsetHeight - 8;
  elements.devotionalBar.classList.toggle('is-solid', passed);
}

/**
 * "Amém": marca como lido, conta o dia na ofensiva e mostra o que dá para fazer depois.
 * @returns {void}
 */
function finishDevotional() {
  const { item } = state.devotional.open;
  stopDevotionalVoice();
  let before = null;
  changeDevotionals((mine) => {
    before = mine;
    return markDevotionalRead(mine, item.id, planToday());
  });
  registerStreakReading({ quiet: true });
  renderDevotionalAfter(afterDevotional(state.devotional.data, before, state.devotional.mine, item.id));
  elements.devotionalAmen.hidden = true;
  elements.devotionalAfter.hidden = false;
  elements.devotionalAfterTitle.focus({ preventScroll: true });
  elements.devotionalAfter.scrollIntoView({ behavior: 'auto', block: 'nearest' });
}

/**
 * Depois do "Amém": o cartão do próximo texto ou, para quem completou uma leva, as fotos dos que entraram.
 * @param {ReturnType<typeof afterDevotional>} after O que mostrar.
 * @returns {void}
 */
function renderDevotionalAfter({ kind, title, text, action, next, photos }) {
  const renewed = kind === 'round';
  elements.devotionalAfter.dataset.kind = kind;
  elements.devotionalAfterTitle.textContent = title;
  elements.devotionalAfterText.hidden = !text;
  elements.devotionalAfterText.textContent = text;
  elements.devotionalMosaic.hidden = !renewed;
  elements.devotionalMosaic.replaceChildren(...photos.map(createDevotionalThumb));
  elements.devotionalNext.hidden = renewed || !next;
  elements.devotionalNext.replaceChildren(...(renewed || !next ? [] : [createDevotionalNextCard(next)]));
  // Com os novos na tela, ver todos é o passo principal; senão, é só uma saída discreta.
  elements.devotionalOthers.textContent = action;
  elements.devotionalOthers.className = renewed ? 'devotional-amen' : 'devotional-plain';
}

/**
 * Cartão grande do próximo devocional, que abre no mesmo lugar.
 * @param {object} item Devocional.
 * @returns {HTMLButtonElement} Cartão.
 */
function createDevotionalNextCard(item) {
  const button = mapElement('button', 'devotional-next-card');
  button.type = 'button';
  const copy = mapElement('span', 'devotional-next-copy');
  copy.append(
    mapElement('span', 'devotional-next-situation', state.devotional.data.situations.find(({ id }) => id === item.situation).name),
    mapElement('span', 'devotional-next-title', keepHyphens(item.title)),
    mapElement('span', 'devotional-next-reference', `${item.reference} · ${item.minutes} min`),
  );
  button.append(createDevotionalThumb(item.photo), copy);
  button.addEventListener('click', () => openDevotional(item.id));
  return button;
}

/**
 * Envia o devocional: menu do aparelho ou, sem ele, copia a mensagem. O link abre este mesmo texto.
 * @returns {Promise<void>}
 */
async function sendDevotional() {
  const { item } = state.devotional.open;
  const link = devotionalLink(appBaseUrl(), item.id);
  const canSend = typeof navigator.share === 'function';
  // Asteriscos viram negrito no WhatsApp; no texto copiado, ficam de fora.
  const text = devotionalMessage(item, link, { bold: canSend });
  const note = (message) => {
    elements.devotionalSendNote.hidden = false;
    elements.devotionalSendNote.textContent = message;
  };
  try {
    if (canSend) {
      await navigator.share({ text });
      return;
    }
    note(await copyStudyText(text) ? '✓ Copiado. Cole na conversa.' : `Copie e envie este link: ${link}`);
  } catch (error) {
    // Fechou o menu do aparelho sem escolher ninguém: não é erro.
    if (error?.name === 'AbortError') return;
    console.error('[devocional] Não foi possível abrir o menu de envio.', error);
    note(`Copie e envie este link: ${link}`);
  }
}

/* ---------- Ouvir o devocional ----------
 * Fila de falas curtas (devotionalSpeech), com o parágrafo em destaque e a tela acompanhando. A voz e a velocidade são
 * as escolhidas em "Voz e velocidade".
 */

/**
 * Botão "Ouvir" e o de pausar, no topo: começa, pausa ou continua do mesmo parágrafo.
 * @returns {void}
 */
function toggleDevotionalVoice() {
  const { open, voice } = state.devotional;
  if (!speech || !open) return;
  if (voice?.playing) {
    pauseDevotionalVoice();
    return;
  }
  // Uma leitura por vez no app.
  stopListening();
  stopSpeaking();
  const current = voice ?? {
    pieces: devotionalSpeech(open.item, shownVerses(open.item, open.passage, open.whole)),
    index: 0, token: 0, quickEnds: 0, timer: null, utterance: null,
    // Confere de vez em quando se a voz continua (ela pode parar com a tela apagada).
    watchdog: window.setInterval(checkDevotionalVoice, 1500),
  };
  current.playing = true;
  current.note = '';
  current.userScrolledAt = 0;
  state.devotional.voice = current;
  keepScreenOn(true);
  speakDevotionalPiece();
}

/**
 * Fala o pedaço atual da fila e destaca o parágrafo dele.
 * @returns {void}
 */
function speakDevotionalPiece() {
  const { voice } = state.devotional;
  window.clearTimeout(voice.timer);
  const piece = voice.pieces[voice.index];
  if (!piece) {
    stopDevotionalVoice();
    return;
  }
  // Número novo: o fim de uma fala anterior (cancelada) será ignorado.
  voice.token += 1;
  const { token } = voice;
  const current = () => state.devotional.voice === voice && token === voice.token && voice.playing;
  if (speech.speaking || speech.pending) speech.cancel();
  const utterance = new globalThis.SpeechSynthesisUtterance(piece.text);
  applyListenVoice(utterance);
  utterance.addEventListener('start', () => {
    if (current()) voice.lastEventAt = Date.now();
  });
  utterance.addEventListener('end', () => {
    if (!current()) return;
    voice.lastEventAt = Date.now();
    // Fala longa que "termina" na hora, três vezes seguidas: o aparelho não está lendo de verdade.
    voice.quickEnds = voice.lastEventAt - voice.startedAt < LISTEN_TOO_FAST_MS && piece.text.length > 30 ? voice.quickEnds + 1 : 0;
    if (voice.quickEnds >= 3) {
      voice.quickEnds = 0;
      pauseDevotionalVoice('A voz não saiu. Confira se há voz em português no aparelho.');
      return;
    }
    voice.index += 1;
    // Uma respirada entre um parágrafo e outro.
    const pause = voice.pieces[voice.index]?.part === piece.part ? 0 : LISTEN_VERSE_GAP_MS * 2;
    voice.timer = window.setTimeout(() => {
      if (current()) speakDevotionalPiece();
    }, pause);
  });
  utterance.addEventListener('error', (event) => {
    if (!current() || event?.error === 'interrupted' || event?.error === 'canceled') return;
    console.info('[devocional] A voz parou com erro:', event?.error);
    pauseDevotionalVoice('A voz parou. Toque em Continuar.');
  });
  // Guarda a fala: alguns navegadores a descartam no meio se ninguém segura.
  voice.utterance = utterance;
  voice.startedAt = Date.now();
  voice.lastEventAt = voice.startedAt;
  speech.speak(utterance);
  renderDevotionalVoice();
  followDevotionalPart(piece.part);
}

/**
 * Pausa a leitura; continuar recomeça o pedaço atual.
 * @param {string} [note] Aviso para a pessoa.
 * @returns {void}
 */
function pauseDevotionalVoice(note = '') {
  const { voice } = state.devotional;
  if (!voice) return;
  voice.playing = false;
  voice.note = note;
  voice.token += 1;
  window.clearTimeout(voice.timer);
  speech.cancel();
  keepScreenOn(false);
  renderDevotionalVoice();
}

/**
 * Para de vez: fim do texto, "Amém", janela fechada ou página escondida.
 * @returns {void}
 */
function stopDevotionalVoice() {
  const { voice } = state.devotional;
  if (!voice) return;
  state.devotional.voice = null;
  window.clearTimeout(voice.timer);
  window.clearInterval(voice.watchdog);
  if (voice.playing) speech.cancel();
  keepScreenOn(false);
  clearDevotionalHighlight();
  renderDevotionalVoice();
}

/** Sem nenhum sinal da voz por alguns segundos (tela apagada, por exemplo), a leitura fica pausada. */
function checkDevotionalVoice() {
  const { voice } = state.devotional;
  if (!voice?.playing || speech.speaking || speech.pending || Date.now() - voice.lastEventAt < LISTEN_STALL_MS) return;
  pauseDevotionalVoice('A leitura parou. Toque em Continuar.');
}

/** Botões de ouvir e de pausar, e o aviso da voz. */
function renderDevotionalVoice() {
  const { open, voice } = state.devotional;
  const playing = Boolean(voice?.playing);
  const label = playing ? 'Pausar' : voice ? 'Continuar' : 'Ouvir';
  elements.devotionalListenLabel.textContent = label;
  elements.devotionalListen.classList.toggle('is-playing', playing);
  elements.devotionalListen.setAttribute('aria-pressed', String(playing));
  elements.devotionalListen.setAttribute('aria-label', voice || !open ? `${label} a leitura em voz alta` : `Ouvir ${open.item.title} em voz alta`);
  elements.devotionalPause.hidden = !voice;
  elements.devotionalPause.classList.toggle('is-playing', playing);
  elements.devotionalPause.setAttribute('aria-label', `${label} a leitura em voz alta`);
  elements.devotionalVoiceNote.hidden = !voice?.note;
  elements.devotionalVoiceNote.textContent = voice?.note ?? '';
}

/** Tira o destaque do parágrafo lido. */
function clearDevotionalHighlight() {
  for (const node of elements.devotionalDialog.querySelectorAll('.is-spoken')) node.classList.remove('is-spoken');
}

/**
 * Destaca o parágrafo que a voz está lendo e rola até ele quando sai de vista, a não ser que a pessoa tenha acabado
 * de rolar a tela por conta própria.
 * @param {string} part Parte (data-part).
 * @returns {void}
 */
function followDevotionalPart(part) {
  clearDevotionalHighlight();
  const node = elements.devotionalDialog.querySelector(`[data-part="${part}"]`);
  if (!node) return;
  node.classList.add('is-spoken');
  if (Date.now() - state.devotional.voice.userScrolledAt < LISTEN_FOLLOW_PAUSE_MS) return;
  const area = elements.devotionalScroll.getBoundingClientRect();
  const box = node.getBoundingClientRect();
  const top = area.top + elements.devotionalBar.offsetHeight + 16;
  if (box.top >= top && box.bottom <= area.bottom - 24) return;
  const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  elements.devotionalScroll.scrollBy({ top: box.top - top - 24, behavior: calm ? 'auto' : 'smooth' });
}

/* ---------- A direção na página "Hoje" e o link ---------- */

/**
 * Página "Hoje": a linha "Devocional". Quem já leu algum vê o próximo, com a foto e o título; quem está chegando vê o
 * convite, com "Novo" até a primeira visita.
 * @returns {void}
 */
function renderTodayDevotional() {
  // Logo depois de uma publicação, o navegador pode juntar a página antiga, ainda guardada, com este arquivo novo.
  if (!elements.todayDevotionalPhoto) return;
  const { devotional } = state;
  const { data, mine } = devotional;
  const reader = Object.keys(mine.read).length > 0;
  const next = reader && data ? followingDevotional(data, mine) : null;
  devotional.today = next;
  // A altura da linha com foto já fica reservada: nada pula quando ela chega.
  elements.todayDevotional.classList.toggle('has-next', reader);
  elements.todayDevotional.setAttribute('aria-haspopup', next ? 'dialog' : 'false');
  elements.todayDevotionalPhoto.hidden = !next;
  elements.todayDevotionalTitle.hidden = !next;
  if (next) {
    elements.todayDevotionalPhoto.src = photoPath(next.photo, 'mini');
    elements.todayDevotionalTitle.textContent = keepHyphens(next.title);
    elements.todayDevotionalText.textContent = `${next.reference}${mine.read[next.id] ? ' · ✓ Lido' : ''}`;
    elements.todayDevotionalNew.hidden = !isNewDevotional(data.items, mine, next);
    return;
  }
  elements.todayDevotionalText.textContent = 'Para ler com calma, do jeito que você está';
  elements.todayDevotionalNew.hidden = mine.opened;
  if (reader) preloadDevotionals();
}

/**
 * Lê os textos com o aparelho parado, só para quem já usa os devocionais: a página "Hoje" mostra o próximo. Se não
 * der certo, a linha continua com o convite.
 * @returns {void}
 */
function preloadDevotionals() {
  const { devotional } = state;
  if (devotional.wanted) return;
  devotional.wanted = true;
  const whenIdle = globalThis.requestIdleCallback ?? ((run) => window.setTimeout(run, 1500));
  whenIdle(() => loadDevotionals().then(renderTodayDevotional, (error) => {
    devotional.wanted = false;
    console.info('[devocional] O próximo texto não apareceu na página Hoje.', error);
  }), { timeout: 4000 });
}

/**
 * Página "Hoje": o cartão "Sua direção", enquanto há uma escolhida, e a linha dos devocionais.
 * @returns {void}
 */
function renderDevotionalStep() {
  const { step } = state.devotional.mine;
  renderTodayDevotional();
  if (step) {
    window.clearTimeout(state.devotional.thanksTimer);
    elements.devotionalNowBody.hidden = false;
    elements.devotionalNowThanks.hidden = true;
    elements.devotionalNowText.textContent = step.text;
  }
  // O "Que bom que você fez" fica uns segundos no lugar do cartão.
  elements.devotionalNow.hidden = !step && elements.devotionalNowThanks.hidden !== false;
}

/**
 * "Já fiz": agradece por alguns segundos e tira o cartão.
 * @returns {void}
 */
function finishDevotionalStep() {
  elements.devotionalNowBody.hidden = true;
  elements.devotionalNowThanks.hidden = false;
  changeDevotionals((mine) => clearStep(mine));
  // O botão tocado sumiu: o foco (e o leitor de tela) vai para a frase.
  elements.devotionalNowThanks.focus({ preventScroll: true });
  window.clearTimeout(state.devotional.thanksTimer);
  state.devotional.thanksTimer = window.setTimeout(() => {
    elements.devotionalNowThanks.hidden = true;
    renderDevotionalStep();
  }, 6000);
}

/**
 * Aberto por um link enviado (?devocional=...): vai direto para o texto, sem esperar a Bíblia carregar.
 * @returns {void}
 */
function openDevotionalFromLink() {
  const search = globalThis.location?.search ?? '';
  if (!/[?&]devocional=/.test(search)) return;
  const id = parseDevotionalLink(search);
  // Tira o parâmetro do endereço: atualizar a página volta ao normal.
  try {
    globalThis.history?.replaceState(null, '', `${location.pathname}${location.hash}`);
  } catch {
    // Sem histórico: o parâmetro fica, sem problema.
  }
  activateView('devotional');
  if (id) openDevotional(id);
  // Sem o arquivo, a página já mostra o aviso de que não abriu.
  else loadDevotionals().then(() => showDevotionalNotice('Este link de devocional está incompleto. Escolha um dos textos abaixo.'), () => {});
}

/**
 * Liga os botões dos devocionais: página, leitura e cartão da página "Hoje".
 * @returns {void}
 */
function bindDevotionalEvents() {
  elements.todayDevotional.addEventListener('click', () => {
    if (state.devotional.today) openDevotional(state.devotional.today.id);
    else openViewFromMenu('devotional');
  });
  elements.devotionalNowDone.addEventListener('click', finishDevotionalStep);
  elements.devotionalNowOpen.addEventListener('click', () => {
    if (state.devotional.mine.step) openDevotional(state.devotional.mine.step.id);
  });
  elements.devotionalNowRemove.addEventListener('click', () => changeDevotionals((mine) => clearStep(mine)));

  elements.devotionalTabs.addEventListener('click', (event) => {
    const tab = event.target.closest('button')?.dataset.devotionalTab;
    if (!tab) return;
    state.devotional.tab = tab;
    renderDevotionalLists();
  });

  elements.devotionalClose.addEventListener('click', () => elements.devotionalDialog.close());
  closeDialogOnBackdrop(elements.devotionalDialog);
  // Fechar pela seta, pela tecla Esc ou pelo "voltar" do celular.
  elements.devotionalDialog.addEventListener('close', () => {
    const { open } = state.devotional;
    stopDevotionalVoice();
    state.devotional.open = null;
    if (state.activeView !== 'devotional' || !open) return;
    // A lista mostra o "Lido", e o foco volta para o cartão (ou a linha) de onde a pessoa saiu.
    renderDevotionalLists();
    const selector = state.devotional.tab === 'momento' ? `[data-situation="${open.item.situation}"]` : `[data-devotional="${open.item.id}"]`;
    document.querySelector(`#devotional-view ${selector}`)?.focus({ preventScroll: true });
  });
  elements.devotionalScroll.addEventListener('scroll', updateDevotionalBar, { passive: true });
  for (const name of ['wheel', 'touchmove']) {
    elements.devotionalScroll.addEventListener(name, () => {
      if (state.devotional.voice) state.devotional.voice.userScrolledAt = Date.now();
    }, { passive: true });
  }
  elements.devotionalPhoto.addEventListener('load', () => elements.devotionalPhoto.classList.add('is-loaded'));
  elements.devotionalListen.addEventListener('click', toggleDevotionalVoice);
  elements.devotionalPause.addEventListener('click', toggleDevotionalVoice);
  elements.devotionalSave.addEventListener('click', () => {
    changeDevotionals((mine) => toggleSavedDevotional(mine, state.devotional.open.item.id));
    renderDevotionalSaved();
    announce(state.devotional.mine.saved.includes(state.devotional.open.item.id) ? 'Devocional guardado.' : 'Tirado dos guardados.');
  });
  elements.devotionalWhole.addEventListener('click', () => {
    state.devotional.open.whole = !state.devotional.open.whole;
    renderDevotionalPassage();
  });
  elements.devotionalStepChoose.addEventListener('click', () => {
    const { item } = state.devotional.open;
    changeDevotionals((mine) => (mine.step?.id === item.id ? clearStep(mine) : chooseStep(mine, item, planToday())));
    renderDevotionalChoice();
  });
  elements.devotionalAmen.addEventListener('click', finishDevotional);
  elements.devotionalSend.addEventListener('click', sendDevotional);
  elements.devotionalChapter.addEventListener('click', () => {
    const { bookId, chapter, start } = state.devotional.open.item;
    elements.devotionalDialog.close();
    openDailyChapter({ bookId, chapter, number: start });
  });
  elements.devotionalOthers.addEventListener('click', () => {
    // "Ver os 12 novos": eles estão nos cartões.
    if (elements.devotionalAfter.dataset.kind === 'round') state.devotional.tab = 'momento';
    elements.devotionalDialog.close();
    openViewFromMenu('devotional');
  });
  // De volta ao app com a leitura em andamento: pede de novo a tela acesa e confere a voz.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || !state.devotional.voice?.playing) return;
    keepScreenOn(true);
    checkDevotionalVoice();
  });
  window.addEventListener('pagehide', stopDevotionalVoice);
  window.addEventListener('storage', (event) => {
    // Mudou em outra aba: a página "Hoje" e a lista acompanham.
    if (event.key !== DEVOTIONALS_STORAGE_KEY && event.key !== null) return;
    changeDevotionals((mine) => mine);
    if (state.activeView === 'devotional' && !elements.devotionalDialog.open) renderDevotionalLists();
  });
  changeDevotionals((mine) => mine);
}

/**
 * Lê um valor local e sinaliza dados inválidos sem ocultar a falha ao usuário.
 * @param {string} key Chave do armazenamento local.
 * @returns {unknown} Valor salvo ou um contêiner vazio quando não há dados.
 */
function readStoredValue(key) {
  try {
    const storedSnapshot = localStorage.getItem(DATA_STORAGE_KEY);
    if (storedSnapshot) {
      const snapshot = JSON.parse(storedSnapshot);
      const field = STORAGE_FIELDS[key];
      return snapshot && typeof snapshot === 'object' && field in snapshot
        ? snapshot[field]
        : null;
    }
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch (error) {
    if (error instanceof SyntaxError || error instanceof DOMException) {
      console.error('[storage] Não foi possível ler os dados locais.', error);
      showStatus('Não foi possível ler os dados salvos neste navegador. Seus dados locais podem estar indisponíveis ou inválidos.', true);
      return null;
    }
    throw error;
  }
}

/**
 * Lê uma lista armazenada sem aceitar formatos inesperados.
 * @param {string} key Chave do armazenamento local.
 * @returns {Array<unknown>} Lista válida ou lista vazia.
 */
function readStoredArray(key) {
  const value = readStoredValue(key);
  return Array.isArray(value) ? value : [];
}

/**
 * Lê um objeto armazenado para as anotações.
 * @param {string} key Chave do armazenamento local.
 * @returns {Record<string, string>} Objeto válido ou objeto vazio.
 */
function readStoredObject(key) {
  const value = readStoredValue(key);
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}

/**
 * Lê as marcações do marca-texto. Item estragado é descartado (o resto continua), para um erro
 * num versículo não apagar as cores de todos os outros.
 * @returns {Record<string, object>} Marcações válidas (objeto vazio se não houver).
 */
function readStoredHighlights() {
  const { highlights, dropped } = normalizeHighlights(readStoredValue(STORAGE_KEYS.highlights));
  if (dropped > 0) {
    console.warn(`[marca-texto] ${dropped} marcação(ões) inválida(s) ignorada(s).`);
  }
  return highlights;
}

/**
 * Lê a posição salva, descartando referências estruturalmente inválidas.
 * @returns {{bookId: string, chapter: number}|null} Posição ou ausência de posição.
 */
function readStoredPosition() {
  const value = readStoredValue(STORAGE_KEYS.position);
  return value && typeof value.bookId === 'string'
    && Number.isInteger(value.chapter) && value.chapter > 0
    ? { bookId: value.bookId, chapter: value.chapter }
    : null;
}

/**
 * Salva o estado completo em uma única chave para tornar importações atômicas.
 * @param {string} key Chave do armazenamento local.
 * @param {unknown} value Valor serializável.
 * @returns {boolean} Indica se os dados foram persistidos.
 */
function persistValue(key, value) {
  try {
    const snapshot = {
      version: 1,
      favorites: state.favorites,
      notes: state.notes,
      completedDays: state.completedDays,
      position: state.position,
      // Marca-texto: entra sempre que houver alguma marca (sem marcas, o registro fica igual ao de antes).
      // IMPORTANTE: sem esta linha, salvar um favorito ou a posição apagaria as cores.
      ...(Object.keys(state.highlights).length > 0 ? { highlights: state.highlights } : {}),
      [STORAGE_FIELDS[key]]: value,
    };
    persistSnapshot(localStorage, DATA_STORAGE_KEY, snapshot);
    return true;
  } catch (error) {
    if (error instanceof DOMException) {
      console.error('[storage] Não foi possível salvar os dados locais.', error);
      showStatus('O navegador não permitiu salvar os dados. Verifique as configurações de armazenamento do site.', true);
      return false;
    }
    throw error;
  }
}

/**
 * Apresenta uma mensagem acessível de estado ou erro da aplicação.
 * @param {string} message Texto para a pessoa usuária.
 * @param {boolean} isError Define a aparência de erro.
 * @returns {void}
 */
function showStatus(message, isError = false) {
  // Um erro novo vale mais que o aviso deixado antes de recarregar (ele não passa por cima depois).
  if (isError) pendingReloadNotice = null;
  elements.status.textContent = message;
  elements.status.hidden = !message;
  elements.status.classList.toggle('is-error', isError);
}

/**
 * Faz uma requisição JSON com tempo limite e mensagens de rede explícitas.
 * @param {string} url Endereço da API.
 * @returns {Promise<unknown>} Resposta JSON validada pelo status HTTP.
 */
async function requestJson(url) {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      // status: 429 e 5xx deixam ler do aparelho (canUseLocalCopy); 404 não.
      throw Object.assign(new Error(`A fonte bíblica respondeu com erro (${response.status}).`), { status: response.status });
    }
    return await response.json();
  } catch (error) {
    // offline: true marca falhas de rede, para a leitura seguir com a cópia do aparelho.
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw Object.assign(new Error('A conexão demorou demais. Tente novamente.'), { offline: true });
    }
    if (error instanceof TypeError) {
      throw Object.assign(new Error('Não foi possível acessar a Bíblia online. Verifique sua conexão.'), { offline: true });
    }
    throw error;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

/**
 * Texto bíblico: tenta a Bíblia online e, sem internet (ou com ela fora do ar), usa o arquivo
 * BPM guardado no aparelho, no mesmo formato. Sem internet, nem tenta a rede (não espera 12 s).
 * @param {string|null} [bookId] Livro (sem ele: lista de livros).
 * @param {number|null} [chapter] Capítulo (sem ele: capítulos do livro).
 * @returns {Promise<object>} Resposta no formato da bible-api.
 */
async function requestBible(bookId = null, chapter = null) {
  // Outra versão: capítulos e versículos saem do arquivo dela (a lista de livros é a mesma da BPM).
  if (bookId && state.version !== DEFAULT_VERSION) {
    return requestVersionText(state.version, bookId, chapter);
  }
  let failure = null;
  if (navigator.onLine !== false) {
    const path = [bookId && encodeURIComponent(bookId), chapter].filter((part) => part !== null && part !== undefined && part !== '').join('/');
    try {
      const data = await requestJson(`${API_BASE}/data/${TRANSLATION}${path ? `/${path}` : ''}`);
      setBibleSource('online');
      return data;
    } catch (error) {
      if (!canUseLocalCopy(error)) throw error;
      failure = error;
      // Informação (não é erro do app): avisa só na primeira vez que passa a ler do aparelho.
      if (state.bibleSource !== 'local') console.info('[bible] Bíblia online indisponível; lendo a cópia do aparelho.', error.message);
    }
  }
  let books;
  try {
    books = await getLocalCorpus();
  } catch (error) {
    // Sem a cópia local (ex.: primeira visita já sem internet): vale o erro original.
    console.error('[bible] Cópia do aparelho indisponível.', error);
    throw failure ?? new Error('Sem internet e sem a Bíblia guardada no aparelho. Abra o app uma vez com internet.');
  }
  const data = localBibleResponse(books, bookId, chapter);
  if (!data) {
    throw new Error('Esse trecho não está na Bíblia guardada no aparelho.');
  }
  setBibleSource('local');
  return data;
}

/**
 * Carrega a lista de livros e retoma a posição salva quando ela ainda existe.
 * @returns {Promise<void>}
 */
async function initializeApp() {
  setReaderLoading(true);
  try {
    const data = await requestBible();
    if (!data || !Array.isArray(data.books) || data.books.length === 0) {
      throw new Error('A fonte bíblica não retornou uma lista de livros válida.');
    }

    state.books = data.books;
    try {
      // Lendo do aparelho, a cópia já está pronta: não lê o arquivo de novo.
      state.bpmBooks = state.bibleSource === 'local' ? await getLocalCorpus() : await loadSearchCorpus(state.books);
      state.searchBooks = state.bpmBooks;
      // Monta antes, sem pressa, a lista de palavras que a primeira busca usaria (fica mais rápida).
      setTimeout(() => prepareBibleSearch(state.searchBooks), 1500);
    } catch (error) {
      // A falha do corpus local não impede a leitura normal dos capítulos.
      console.error('[bible] Não foi possível preparar a busca local.', error);
    }
    // Versão escolhida antes (não a BPM): o primeiro capítulo já abre nela.
    await restoreSavedVersion();
    elements.importBackup.disabled = false;
    elements.importBackup.setAttribute('aria-disabled', 'false');
    const savedPosition = state.position;
    const canRestorePosition = savedPosition
      && state.books.some((book) => book.id === savedPosition.bookId);
    // Aberto pela notificação (?versiculo=... ou, com plano, ?leitura=...) ou por um convite (?plano=...).
    const link = takeVerseLink();
    const params = new URLSearchParams(globalThis.location?.search ?? '');
    const planLink = params.has('plano') || params.has('leitura') ? (await state.plans.ready, takePlanLink()) : null;
    // Convite para um grupo de leitura (?grupo=CÓDIGO).
    const groupCode = params.has('grupo') ? takeGroupLink() : null;
    let loaded = false;
    if (planLink?.kind === 'reading') {
      const status = planStatus(state.plans.data, state.plans.list, planToday());
      const reference = status?.plan.id === planLink.planId && status.day
        ? status.day.readings.find((ref) => !status.progress.partial.includes(ref)) ?? status.day.readings[0]
        : null;
      const [bookId, chapter] = reference ? reference.split('.') : [];
      if (bookId && state.books.some((book) => book.id === bookId)) {
        state.currentBookId = bookId;
        populateBookSelect();
        loaded = await loadChapter(bookId, Number(chapter));
      }
    }
    if (!loaded && link && state.books.some((book) => book.id === link.bookId)) {
      state.currentBookId = link.bookId;
      populateBookSelect();
      loaded = await loadChapter(link.bookId, link.chapter, { focusVerse: link.verse });
    }
    if (!loaded) {
      state.currentBookId = canRestorePosition ? savedPosition.bookId : state.books[0].id;
      populateBookSelect();
      loaded = await loadChapter(
        state.currentBookId,
        canRestorePosition ? savedPosition.chapter : 1,
      );
    }
    if (!loaded && canRestorePosition) {
      state.currentBookId = state.books[0].id;
      state.position = null;
      populateBookSelect();
      loaded = await loadChapter(state.currentBookId, 1);
    }
    if (!loaded) {
      return;
    }
    renderFavorites();
    renderTodayContinue();
    // A versão escolhida não abriu (ex.: sem internet e sem a cópia): avisa agora, com o capítulo na tela.
    if (state.versionNotice) {
      showStatus(state.versionNotice, true);
      state.versionNotice = null;
    }
    // Convite (ou leitura de um plano que não é o ativo): abre a página do plano.
    if (planLink && (planLink.kind === 'invite' || planStatus(state.plans.data, state.plans.list, planToday())?.plan.id !== planLink.planId)) {
      showPlanDetail(planLink.planId, { invite: planLink.kind === 'invite' });
    }
    if (groupCode) {
      openGroupInvite(groupCode);
    } else if (params.has('grupo')) {
      showStatus('Este link de convite para grupo está incompleto. Peça o link de novo para quem convidou você.', true);
    }
  } catch (error) {
    console.error('[bible] Falha ao iniciar a leitura.', error);
    showStatus(error.message || 'Não foi possível carregar a Bíblia. Tente novamente.', true);
    elements.chapterTitle.textContent = 'Não foi possível carregar';
    renderEmptyVerses('Verifique sua conexão e atualize a página para tentar novamente.');
  } finally {
    setReaderLoading(false);
    // Só depois do primeiro capítulo: um toque em "Ler o capítulo" antes disso seria trocado por ele.
    prepareDailyWord();
  }
}

/**
 * Lê o USFX incluído no app e mantém apenas livros conhecidos na lista BPM da API.
 * @param {Array<{id: string, name: string}>|null} availableBooks Livros do leitor ou null para todo o corpus.
 * @returns {Promise<Array<object>>} Corpus local estruturado para busca.
 */
async function loadSearchCorpus(availableBooks = null) {
  const response = await fetch('./corpus/por-bpm.usfx.xml');
  if (!response.ok) {
    throw new Error(`O corpus local respondeu com erro (${response.status}).`);
  }
  const documentXml = new DOMParser().parseFromString(await response.text(), 'application/xml');
  if (documentXml.querySelector('parsererror')) {
    throw new Error('O corpus local BPM não contém XML válido.');
  }

  const availableById = availableBooks && new Map(availableBooks.map((book) => [book.id, book]));
  const parsedById = new Map();
  for (const xmlBook of documentXml.querySelectorAll('book')) {
    const idElement = Array.from(xmlBook.children).find((element) => element.tagName === 'id');
    const bookId = idElement?.getAttribute('id');
    const localName = xmlBook.querySelector('toc[level="2"]')?.textContent.trim()
      || xmlBook.querySelector('h')?.textContent.trim();
    const apiBook = availableById ? availableById.get(bookId) : { name: localName || bookId };
    if (!apiBook) {
      continue;
    }

    const chaptersByNumber = new Map();
    let activeChapter = null;
    let activeVerse = null;
    const ignoredTags = new Set(['f', 'x', 'fig', 'id', 'ide', 'h', 'toc', 'rem', 's', 'r', 'mt']);
    // jesus: o texto está dentro de <wj> (palavras de Jesus), usado pelo modo conversa.
    const visit = (node, jesus = false) => {
      if (node.nodeType === Node.ELEMENT_NODE) {
        const tag = node.tagName;
        if (tag === 'c') {
          const number = Number(node.getAttribute('id'));
          activeChapter = Number.isInteger(number) ? number : null;
          activeVerse = null;
          if (activeChapter !== null) {
            chaptersByNumber.set(activeChapter, { chapter: activeChapter, verses: [] });
          }
          return;
        }
        if (tag === 'v') {
          const number = Number.parseInt(node.getAttribute('id'), 10);
          activeVerse = activeChapter !== null && Number.isInteger(number)
            ? { number, rawParts: [] }
            : null;
          if (activeVerse) {
            chaptersByNumber.get(activeChapter).verses.push(activeVerse);
          }
          return;
        }
        if (tag === 've') {
          activeVerse = null;
          return;
        }
        if (ignoredTags.has(tag)) {
          return;
        }
        for (const child of node.childNodes) {
          visit(child, jesus || tag === 'wj');
        }
        return;
      }
      if (node.nodeType === Node.TEXT_NODE && activeVerse) {
        activeVerse.rawParts.push({ text: node.nodeValue, jesus });
      }
    };

    for (const child of xmlBook.childNodes) {
      visit(child);
    }
    parsedById.set(bookId, {
      id: bookId,
      name: apiBook.name,
      chapters: [...chaptersByNumber.values()].map((chapter) => ({
        ...chapter,
        verses: chapter.verses
          .map(({ number, rawParts }) => {
            // Mesmo texto de sempre (espaços limpos). As partes só ficam guardadas quando o
            // versículo tem fala de Jesus, para o modo conversa, sem pesar no corpus inteiro.
            const parts = normalizeParts(rawParts);
            const text = parts.map((part) => part.text).join('');
            return parts.some((part) => part.jesus) ? { number, text, parts } : { number, text };
          })
          .filter((verse) => verse.text),
      })),
    });
  }

  // Mantém a ordem e a disponibilidade dos livros definidas pelo leitor BPM existente.
  return availableBooks
    ? availableBooks.flatMap((book) => (parsedById.has(book.id) ? [parsedById.get(book.id)] : []))
    : [...parsedById.values()];
}

/**
 * Lê o corpus completo uma única vez e reaproveita o resultado.
 * O versículo do dia e "Como você está hoje?" usam a mesma leitura; se falhar,
 * a próxima chamada tenta de novo em vez de guardar o erro para sempre.
 * @returns {Promise<Array<object>>} Corpus local estruturado.
 */
function getLocalCorpus() {
  state.localCorpusPromise ??= loadSearchCorpus().then((books) => {
    // Com a Bíblia do aparelho pronta, as passagens ligadas do livro aberto podem aparecer.
    if (!state.localCorpusReady) {
      state.localCorpusReady = true;
      ensureCrossRefs(state.currentBookId);
    }
    return books;
  }).catch((error) => {
    state.localCorpusPromise = null;
    throw error;
  });
  return state.localCorpusPromise;
}

/* ==========================================================================
   Versões da Bíblia (catálogo e créditos em src/bible-versions.mjs; arquivos em data/versoes/)
   A BPM continua vindo da bible-api (com o arquivo do aparelho sem internet). As outras versões
   vêm de um arquivo do próprio app, baixado na primeira vez e guardado pelo service worker.
   ========================================================================== */

/**
 * Versão guardada neste navegador (sem armazenamento: nenhuma).
 * @returns {string|null} Id salvo.
 */
function readVersionPreference() {
  try {
    return localStorage.getItem(VERSION_STORAGE_KEY);
  } catch {
    return null;
  }
}

/**
 * Guarda a versão escolhida (a BPM também, para o backup e a troca levarem a escolha).
 * @param {string} id Id da versão.
 * @returns {void}
 */
function saveVersionPreference(id) {
  try {
    localStorage.setItem(VERSION_STORAGE_KEY, id);
  } catch (error) {
    // Sem armazenamento, a escolha vale só nesta visita.
    console.warn('[versoes] Não foi possível salvar a versão escolhida.', error);
  }
}

/**
 * Livros de uma versão (o texto inteiro), lidos uma vez por visita. A BPM é a cópia do aparelho.
 * Se a leitura falhar, a próxima chamada tenta de novo (o erro não fica guardado).
 * @param {string} id Id da versão.
 * @returns {Promise<Array<object>>} Livros no formato do corpus ({id, name, chapters}).
 */
function getVersionBooks(id) {
  if (id === DEFAULT_VERSION || !findVersion(id)) {
    return getLocalCorpus();
  }
  let promise = state.versionBooks.get(id);
  if (!promise) {
    promise = fetchVersionBooks(id).catch((error) => {
      state.versionBooks.delete(id);
      throw error;
    });
    state.versionBooks.set(id, promise);
  }
  return promise;
}

/**
 * Baixa (ou pega a cópia guardada) e confere o arquivo de uma versão.
 * @param {string} id Id da versão.
 * @returns {Promise<Array<object>>} Livros, com os nomes e a ordem do leitor.
 */
async function fetchVersionBooks(id) {
  const version = versionOf(id);
  let response;
  try {
    response = await fetch(versionFileUrl(id));
  } catch {
    throw new Error(navigator.onLine === false
      ? `Sem internet, e a ${version.nome} ainda não está guardada neste aparelho.`
      : `Não foi possível baixar a ${version.nome} agora.`);
  }
  if (!response.ok) {
    throw new Error(`Não foi possível baixar a ${version.nome} agora (erro ${response.status}).`);
  }
  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error(`O arquivo da ${version.nome} chegou incompleto.`);
  }
  return readVersionFile(data, id, state.books.length ? state.books : null);
}

/**
 * Capítulos ou versículos de outra versão, no formato da bible-api (o resto do leitor não muda).
 * @param {string} id Id da versão.
 * @param {string} bookId Livro.
 * @param {number|null} chapter Capítulo (sem ele: os capítulos do livro).
 * @returns {Promise<object>} Resposta.
 */
async function requestVersionText(id, bookId, chapter) {
  const books = await getVersionBooks(id);
  const data = localBibleResponse(books, bookId, chapter);
  if (!data) {
    throw new Error(`Esse trecho não está na ${versionOf(id).nome}.`);
  }
  // O texto vem de um arquivo do próprio app: o aviso "a Bíblia online não respondeu" não vale aqui.
  setBibleSource('online');
  return data;
}

/**
 * Ao abrir o app: volta para a versão escolhida antes. Sem conseguir abri-la (por exemplo, sem
 * internet e sem a cópia), lê a BPM nesta visita e avisa (a escolha continua guardada).
 * @returns {Promise<void>}
 */
async function restoreSavedVersion() {
  const saved = resolveVersionId(readVersionPreference());
  if (saved !== DEFAULT_VERSION) {
    try {
      const books = await getVersionBooks(saved);
      state.version = saved;
      state.searchBooks = books;
      setTimeout(() => prepareBibleSearch(books), 1500);
    } catch (error) {
      console.warn('[versoes] A versão escolhida não abriu; a leitura segue na BPM.', error);
      state.versionNotice = `${error.message} Por enquanto, a leitura segue na BPM.`;
    }
  }
  renderVersionChrome();
}

/**
 * Sigla de uma versão ao lado da referência (favoritos e marcados de outra versão).
 * @param {string} id Id da versão.
 * @returns {HTMLElement} Etiqueta.
 */
function createVersionChip(id) {
  const version = versionOf(id);
  const chip = document.createElement('span');
  chip.className = 'version-chip';
  chip.textContent = version.sigla;
  chip.title = version.nome;
  chip.setAttribute('aria-label', `Texto da ${version.nome}`);
  return chip;
}

/**
 * Tudo o que mostra a versão atual: linha acima do título, item do painel "Aa" e crédito no fim do capítulo.
 * @returns {void}
 */
function renderVersionChrome() {
  const version = versionOf(state.version);
  if (!state.globalSearch) {
    elements.translationLabel.textContent = version.rotulo;
  }
  elements.versionOpen.setAttribute('aria-label', `Versão da Bíblia: ${version.nome}. Trocar a versão`);
  elements.versionSettingName.textContent = version.sigla;
  // Crédito (exigência das licenças abertas): texto e, quando há, o link da licença.
  elements.sourceCaption.textContent = version.credito;
  if (version.licenca.url) {
    const link = document.createElement('a');
    link.href = version.licenca.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = `Ver a licença ${version.licenca.nome}`;
    elements.sourceCaption.append(' ', link);
  }
}

/**
 * Diz quais versões já estão guardadas no aparelho (para a janela mostrar "Guardada no aparelho").
 * @returns {Promise<Set<string>>} Ids guardados (vazio quando o navegador não deixa ver).
 */
async function findSavedVersions() {
  const saved = new Set();
  if (typeof caches !== 'object' || typeof caches?.match !== 'function') return saved;
  await Promise.all(BIBLE_VERSIONS.filter((version) => version.fonte).map(async (version) => {
    try {
      if (await caches.match(versionFileUrl(version.id), { ignoreSearch: true })) saved.add(version.id);
    } catch {
      // Sem acesso ao cache: a janela só não diz que está guardada.
    }
  }));
  return saved;
}

/**
 * Desenha a lista da janela de versões.
 * @param {Set<string>} [saved] Versões já guardadas no aparelho.
 * @returns {void}
 */
function renderVersionList(saved = state.versionSaved) {
  state.versionSaved = saved;
  const loading = state.versionLoading;
  // A lista é desenhada de novo (ex.: quando descobre o que está guardado): o foco volta para o mesmo item.
  const focused = elements.versionList.contains(document.activeElement) ? document.activeElement.dataset.version : null;
  elements.versionList.setAttribute('aria-busy', String(Boolean(loading)));
  elements.versionList.replaceChildren(...BIBLE_VERSIONS.map((version) => {
    const current = version.id === state.version;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'version-option';
    button.dataset.version = version.id;
    button.setAttribute('aria-pressed', String(current));
    button.disabled = Boolean(loading) && loading !== version.id;
    button.classList.toggle('is-loading', loading === version.id);

    const head = document.createElement('span');
    head.className = 'version-option-head';
    const name = document.createElement('span');
    name.className = 'version-option-name';
    name.textContent = version.nome;
    const sigla = document.createElement('span');
    sigla.className = 'version-option-sigla';
    sigla.textContent = version.sigla;
    head.append(name, sigla);

    const summary = document.createElement('span');
    summary.className = 'version-option-summary';
    summary.textContent = version.resumo;

    const meta = document.createElement('span');
    meta.className = 'version-option-meta';
    let where = '';
    if (loading === version.id) where = 'Baixando…';
    else if (current) where = 'Lendo agora';
    else if (!version.fonte || saved?.has(version.id)) where = 'Guardada no aparelho';
    else where = `Baixa cerca de ${formatDownloadSize(version.tamanhoKb)} na primeira vez`;
    meta.textContent = `${version.licenca.nome} · ${where}`;

    const check = document.createElement('span');
    check.className = 'version-option-check';
    check.setAttribute('aria-hidden', 'true');
    button.append(head, summary, meta, check);
    button.addEventListener('click', () => chooseVersion(version.id));
    return button;
  }));
  if (focused) {
    elements.versionList.querySelector(`[data-version="${focused}"]`)?.focus({ preventScroll: true });
  }
}

/**
 * Mostra (ou limpa) o aviso da janela de versões.
 * @param {string} message Texto ('' esconde).
 * @param {boolean} [isError] Erro.
 * @returns {void}
 */
function showVersionMessage(message, isError = false) {
  elements.versionMessage.textContent = message;
  elements.versionMessage.hidden = !message;
  elements.versionMessage.classList.toggle('is-error', isError);
}

/**
 * Abre a janela de versões.
 * @returns {void}
 */
function openVersionDialog() {
  // De onde a janela foi aberta (o foco volta para lá ao fechar).
  state.versionOpener = document.activeElement;
  // Aberta pelo painel "Aa": o painel fecha, a janela fica por cima.
  setTextSizePanel(false);
  showVersionMessage('');
  renderVersionList();
  if (!elements.versionDialog.open) elements.versionDialog.showModal();
  // O foco vai para a versão atual (quem usa teclado ou leitor de tela começa por ela).
  elements.versionList.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
  findSavedVersions().then((saved) => {
    if (elements.versionDialog.open && !state.versionLoading) renderVersionList(saved);
  });
}

/**
 * Troca a versão do leitor e da busca, sem a pessoa perder o lugar.
 * @param {string} id Versão escolhida.
 * @param {{save?: boolean}} [options] save: guardar a escolha (false quando veio de outra aba).
 * @returns {Promise<void>}
 */
async function chooseVersion(id, { save = true } = {}) {
  const version = findVersion(id);
  if (!version || state.versionLoading) return;
  if (id === state.version) {
    if (elements.versionDialog.open) elements.versionDialog.close();
    return;
  }
  if (!state.books.length) {
    showVersionMessage('Espere a Bíblia terminar de carregar e tente de novo.', true);
    return;
  }
  state.versionLoading = id;
  renderVersionList();
  showVersionMessage(version.fonte ? `Preparando a ${version.nome}…` : '');
  let books;
  try {
    books = id === DEFAULT_VERSION ? state.bpmBooks : await getVersionBooks(id);
  } catch (error) {
    console.warn('[versoes] Não foi possível abrir a versão.', error);
    state.versionLoading = null;
    renderVersionList();
    showVersionMessage(`${error.message} Escolha outra versão ou tente de novo${navigator.onLine === false ? ' com internet' : ''}.`, true);
    return;
  }
  state.versionLoading = null;
  // Só a versão escolhida fica na memória (cada uma ocupa alguns megabytes).
  for (const key of [...state.versionBooks.keys()]) {
    if (key !== id) state.versionBooks.delete(key);
  }
  state.version = id;
  if (save) saveVersionPreference(id);
  state.searchBooks = books.length ? books : state.bpmBooks;
  setTimeout(() => prepareBibleSearch(state.searchBooks), 300);
  // A voz lia o texto da versão anterior.
  if (state.listen.active) stopListening();
  if (elements.versionDialog.open) elements.versionDialog.close();
  renderVersionChrome();
  await showTextInVersion();
  announce(`Lendo na ${version.nome}.`);
}

/**
 * Mostra de novo o que estava na tela, agora na versão escolhida: refaz a busca por palavra ou frase, a
 * busca por versículos ("João 3:16-18") ou o capítulo, no mesmo ponto da leitura.
 * @returns {Promise<void>}
 */
async function showTextInVersion() {
  if (state.globalSearch?.offered) {
    // Versículos do assunto oferecido: os mesmos, no texto da versão nova.
    state.globalSearch = { ...state.globalSearch, version: state.version, offer: state.globalSearch.subject };
    openOfferedSubject({ move: false });
    return;
  }
  if (state.globalSearch) {
    await searchText(state.globalSearch.query, ++state.searchRequestVersion, { limit: Math.max(50, state.globalSearch.results.length), move: false });
    return;
  }
  if (!state.currentBookId || !state.currentVerses.length) return;
  // Busca por versículos: depois de recarregar, mostra os mesmos números, com a mesma busca.
  const matchNumbers = state.searchMatches ? new Set(state.searchMatches.map((verse) => verse.number)) : null;
  const query = elements.searchInput.value;
  const summary = elements.searchSummaryText.textContent;
  const anchor = findReadingAnchor();
  const loaded = await loadChapter(state.currentBookId, state.currentChapter);
  if (!loaded) return;
  if (matchNumbers) {
    state.searchMatches = state.currentVerses.filter((verse) => matchNumbers.has(verse.number));
    elements.searchInput.value = query;
    elements.searchSummaryText.textContent = summary;
    elements.searchSummary.hidden = false;
    renderChapter();
  }
  restoreReadingAnchor(anchor);
}

/**
 * Liga a janela de versões, o item do painel "Aa" e a troca feita em outra aba.
 * @returns {void}
 */
function initializeVersions() {
  renderVersionChrome();
  elements.versionOpen.addEventListener('click', openVersionDialog);
  elements.versionSetting.addEventListener('click', openVersionDialog);
  elements.closeVersion.addEventListener('click', () => elements.versionDialog.close());
  closeDialogOnBackdrop(elements.versionDialog);
  // Aberta pelo item do painel "Aa" (que fechou): o foco volta para o botão "Aa", que continua na tela.
  elements.versionDialog.addEventListener('close', () => {
    if (state.versionOpener === elements.versionSetting) {
      elements.textSizeToggle.focus({ preventScroll: true });
    }
    state.versionOpener = null;
  });
  // Outra aba trocou a versão: esta acompanha (sem gravar de novo).
  window.addEventListener('storage', (event) => {
    if (event.key !== VERSION_STORAGE_KEY) return;
    const id = resolveVersionId(event.newValue);
    if (id !== state.version) chooseVersion(id, { save: false });
  });
}

/**
 * Preenche o seletor de livros usando os nomes fornecidos pela tradução.
 * @returns {void}
 */
function populateBookSelect() {
  elements.bookSelect.replaceChildren();
  for (const book of state.books) {
    const option = document.createElement('option');
    option.value = book.id;
    option.textContent = book.name;
    elements.bookSelect.append(option);
  }
  elements.bookSelect.value = state.currentBookId;
  elements.bookSelect.disabled = false;
}

/**
 * Obtém e guarda em memória os capítulos de um livro.
 * @param {string} bookId Identificador do livro na API.
 * @returns {Promise<Array<{chapter: number}>>} Capítulos disponíveis.
 */
async function getChapters(bookId) {
  if (state.chaptersByBook.has(bookId)) {
    return state.chaptersByBook.get(bookId);
  }

  const data = await requestBible(bookId);
  if (!data || !Array.isArray(data.chapters)) {
    throw new Error('A fonte bíblica não retornou capítulos válidos para este livro.');
  }
  state.chaptersByBook.set(bookId, data.chapters);
  return data.chapters;
}

/**
 * Carrega um capítulo e atualiza os controles do leitor.
 * @param {string} bookId Identificador do livro.
 * @param {number|null} chapter Número do capítulo, ou nulo para o primeiro capítulo.
 * @param {{focusVerse?: number, persistPosition?: boolean, searchRequestVersion?: number}} options Opções de destaque, persistência e validade da busca.
 * @returns {Promise<boolean>} Indica se o capítulo foi carregado.
 */
async function loadChapter(bookId, chapter, options = {}) {
  if (elements.studyDialog.open) closeStudy();
  const requestVersion = ++state.requestVersion;
  setReaderLoading(true);
  state.searchMatches = null;
  state.searchTerm = '';
  state.globalSearch = null;
  elements.searchInput.value = '';
  elements.searchSummary.hidden = true;
  elements.searchSummaryText.textContent = '';
  hideSearchButtons();
  try {
    const chapters = await getChapters(bookId);
    if (requestVersion !== state.requestVersion
        || (options.searchRequestVersion !== undefined
          && options.searchRequestVersion !== state.searchRequestVersion)) {
      return false;
    }
    const targetChapter = chapter ?? chapters[0]?.chapter;
    const requestedChapter = chapters.find((item) => Number(item.chapter) === Number(targetChapter));
    if (!requestedChapter) {
      throw new Error('Esse capítulo não foi encontrado na tradução selecionada.');
    }
    const data = await requestBible(bookId, requestedChapter.chapter);
    if (requestVersion !== state.requestVersion
        || (options.searchRequestVersion !== undefined
          && options.searchRequestVersion !== state.searchRequestVersion)) {
      return;
    }
    if (!data || !Array.isArray(data.verses)) {
      throw new Error('A fonte bíblica não retornou os versículos deste capítulo.');
    }

    state.currentBookId = bookId;
    state.currentChapter = Number(requestedChapter.chapter);
    state.currentVerses = data.verses.map((verse) => ({
      number: Number(verse.verse),
      // Sem as sobras de tradução que vêm no texto da BPM (ver stripStrayText).
      text: stripStrayText(verse.text),
      book: data.verses[0]?.book || getBookName(bookId),
      // Versão do texto (só quando não é a BPM): vai junto ao favoritar, marcar, compartilhar e estudar.
      ...versionField(state.version),
    }));
    state.focusedVerse = options.focusVerse || null;
    // Conversa do capítulo (null quando ele não tem o botão "Conversa").
    state.conversation = findChapterConversation(bookId, state.currentChapter, state.currentVerses);
    state.chatSelectedVerse = null;
    // Modo simples: capítulo novo começa com todas as linhas fechadas.
    state.openVerseKey = null;
    // A IA só conhece o capítulo aberto: capítulo novo, conversa nova.
    resetAskForChapter(`${state.version}:${bookId}:${state.currentChapter}`);
    // Se este capítulo já foi lido, o aviso aparece ao desenhar.
    state.chapterReadBefore = getChapterRecord(getReadingLog(), bookId, state.currentChapter);
    state.position = { bookId, chapter: state.currentChapter };
    elements.bookSelect.value = bookId;
    populateChapterSelect(chapters);
    renderChapter();
    startChapterReading();
    // Abrir outro capítulo à mão encerra o "Ouvir capítulo" (quando é a própria leitura que passa
    // para o próximo capítulo, ela continua).
    if (state.listen.active && !state.listen.advancing
        && (state.listen.bookId !== bookId || state.listen.chapter !== state.currentChapter)) {
      stopListening();
    }
    if (state.focusedVerse) {
      requestAnimationFrame(scrollToFocusedVerse);
    }
    if (options.persistPosition !== false && persistValue(STORAGE_KEYS.position, state.position)) {
      showStatus('');
    }
    return true;
  } catch (error) {
    if (requestVersion !== state.requestVersion
        || (options.searchRequestVersion !== undefined
          && options.searchRequestVersion !== state.searchRequestVersion)) {
      return false;
    }
    console.error('[bible] Falha ao carregar o capítulo.', error);
    showStatus(error.message || 'Não foi possível carregar este capítulo.', true);
    elements.bookSelect.value = state.currentBookId;
    elements.chapterTitle.textContent = 'Leitura indisponível';
    state.chapterReadBefore = null;
    state.conversation = null;
    renderReadingModeControl(false);
    elements.askDock.hidden = true;
    elements.introCard.hidden = true;
    renderReadNotice();
    renderEmptyVerses('Tente novamente ou escolha outro capítulo.');
    return false;
  } finally {
    if (requestVersion === state.requestVersion) {
      setReaderLoading(false);
    }
  }
}

/**
 * Atualiza o seletor de capítulos e os controles de navegação.
 * @param {Array<{chapter: number}>} chapters Capítulos do livro ativo.
 * @returns {void}
 */
function populateChapterSelect(chapters) {
  elements.chapterSelect.replaceChildren();
  const bookId = state.currentBookId;
  for (const chapter of chapters) {
    const option = document.createElement('option');
    option.value = String(chapter.chapter);
    // ✓ ao lado dos capítulos que a pessoa já terminou.
    option.textContent = isChapterRead(bookId, chapter.chapter) ? `${chapter.chapter} ✓` : String(chapter.chapter);
    elements.chapterSelect.append(option);
  }
  elements.chapterSelect.value = String(state.currentChapter);
  elements.chapterSelect.disabled = false;

  const position = chapters.findIndex((item) => Number(item.chapter) === state.currentChapter);
  elements.previous.disabled = position <= 0;
  elements.next.disabled = position < 0 || position >= chapters.length - 1;
  elements.previousBottom.disabled = elements.previous.disabled;
  elements.nextBottom.disabled = elements.next.disabled;
}

/**
 * Mostra o capítulo e recria as ações de cada versículo.
 * @returns {void}
 */
function renderChapter() {
  // O capítulo vai ser desenhado de novo: a paleta do marca-texto aberta sai junto.
  closeHighlightPalette();
  renderReadNotice();
  renderAskDock();
  // Barra do plano e "Fim da leitura de hoje", quando o capítulo é a leitura do plano.
  renderPlanReading();
  // Botão "Ouvir" e, depois de desenhar, o destaque do versículo que a voz está lendo.
  renderListenButton();
  scheduleListenHighlight();
  // Barra "Voltar para ..." enquanto a pessoa percorre as passagens ligadas.
  renderCrossRefTrail();
  // Botão "Sobre o livro" e, no capítulo 1, o cartão da introdução.
  renderIntroEntry();
  elements.studyChapter.disabled = Boolean(state.globalSearch) || !state.currentVerses.length;
  // Nos resultados da busca, as ferramentas de IA do capítulo saem da tela (styles.css).
  elements.verseList.closest?.('.reader-card')?.classList.toggle('is-search', Boolean(state.globalSearch));
  // Se o foco estava na barra de ações da conversa, volta para o mesmo botão depois de redesenhar
  // (favoritar ou anotar redesenha o capítulo).
  const chatFocus = findChatActionsFocus();
  if (state.globalSearch) {
    renderGlobalSearchResults();
    return;
  }
  const bookName = getBookName(state.currentBookId);
  elements.chapterTitle.textContent = `${bookName} ${state.currentChapter}`;
  elements.chapterPosition.textContent = `${state.currentVerses.length} versículos`;
  elements.translationLabel.textContent = versionOf(state.version).rotulo;
  elements.verseList.replaceChildren();

  // Modo conversa: só no capítulo inteiro (a busca dentro do capítulo mostra a lista normal).
  // No modo simples não aparece: o capítulo fica sempre em texto (a escolha "Conversa" fica guardada).
  const conversation = state.searchMatches || state.simpleMode ? null : state.conversation;
  renderReadingModeControl(Boolean(conversation));
  const showChat = Boolean(conversation) && state.readingMode === 'conversa';
  elements.verseList.classList.toggle('is-chat', showChat);
  if (showChat) {
    renderConversation(conversation, bookName, chatFocus);
    syncCrossRefs();
    return;
  }

  const verses = state.searchMatches || state.currentVerses;
  if (verses.length === 0) {
    renderEmptyVerses(state.searchTerm ? 'Nenhum versículo corresponde à busca neste capítulo.' : 'Este capítulo não possui versículos disponíveis.');
    return;
  }

  // Palavras difíceis: cada uma sublinhada na primeira vez do capítulo (medidas, uma vez por versículo).
  const glossary = glossaryLinksFor(verses.map((verse) => ({ text: verse.text, verse: verse.number })));
  verses.forEach((verse, index) => {
    elements.verseList.append(createVerseRow(verse, bookName, state.currentBookId, state.currentChapter, {
      crossRefs: true,
      glossary: glossary?.[index],
    }));
  });
  syncCrossRefs();
}

/**
 * Mostra o que a busca achou: a passagem conhecida (cartão), os versículos da página atual, com as ações locais, e o quadro
 * no alto, que diz o que foi procurado.
 * @returns {void}
 */
function renderGlobalSearchResults() {
  const found = state.globalSearch;
  const searching = found.kind === 'searching';
  const { summary, count, hint } = searching
    ? { summary: `Procurando “${found.query}”…`, count: '', hint: 'Procurando os versículos mais parecidos com o que você lembra…' }
    : searchMessages(found);
  // Resultados da busca são sempre uma lista: sem seletor "Texto" / "Conversa" e sem balões.
  renderReadingModeControl(false);
  // A pergunta é sobre um capítulo; nos resultados da busca o campo some.
  elements.askDock.hidden = true;
  // A introdução também é do livro aberto: sem cartão em cima dos resultados.
  renderIntroEntry();
  elements.verseList.classList.toggle('is-chat', false);
  elements.chapterTitle.textContent = 'Resultados da busca';
  elements.chapterPosition.textContent = count;
  elements.translationLabel.textContent = versionOf(found.version).rotulo;
  if (hint) renderEmptyVerses(hint);
  else elements.verseList.replaceChildren(...found.results.map((result) => createSearchResult(result, found.version)));
  if (found.passage) elements.verseList[found.passageLast ? 'append' : 'prepend'](createPassageCard(found.passage, found.kind !== 'passage'));

  elements.searchSummaryText.textContent = found.later ? `${summary} Ainda estou procurando…` : summary;
  hideSearchButtons();
  elements.searchSummary.hidden = false;
  elements.searchLoadMore.hidden = found.results.length >= found.total;
  // A busca por palavra acha palavras inteiras (e o plural). Com uma palavra só, o botão refaz a busca com "*",
  // que acha também as palavras que começam com ela ("amar" → "amarás", "amaram").
  const words = found.kind === 'words' ? parseWordQuery(found.term)?.words ?? [] : [];
  if (words.length === 1 && !words[0].prefix && words[0].text.length >= 3 && !/^\d+$/.test(words[0].text)) {
    elements.searchPrefix.textContent = `Incluir palavras que começam com “${searchedWord()}”`;
    elements.searchPrefix.hidden = false;
  }
  if (found.offer) {
    elements.searchOffer.textContent = `Ver versículos escolhidos sobre ${SUBJECTS[found.offer]}`;
    elements.searchOffer.hidden = false;
  }
}

/** Some com os botões do quadro da busca. */
function hideSearchButtons() {
  for (const button of [elements.searchLoadMore, elements.searchPrefix, elements.searchOffer]) button.hidden = true;
}

/** A palavra procurada como a pessoa escreveu ("Deus", não "deus"), sem o "*" e a pontuação. */
function searchedWord() {
  const { term } = state.globalSearch;
  return term.replace(/[^\p{L}\p{N}]+/gu, '') || (parseWordQuery(term)?.words[0].text ?? '');
}

/**
 * Um versículo da busca: a referência, que abre o capítulo, e a linha com as ações.
 * @param {import('./bible-search.mjs').FoundVerse} result Versículo.
 * @param {string} version Versão aberta.
 * @returns {HTMLElement} Resultado.
 */
function createSearchResult(result, version) {
  const entry = document.createElement('section');
  entry.className = 'global-result';
  const reference = document.createElement('button');
  reference.className = 'reference-link global-result-reference';
  reference.type = 'button';
  reference.textContent = `${result.bookName} ${result.chapter}:${result.number}`;
  // Versículo que a versão aberta não traz: abre no que fica logo antes dele.
  reference.addEventListener('click', () => openVerse(result.bookId, result.chapter, result.version ? result.openAt : result.number));
  // O texto é da versão aberta; só quando ela não traz o versículo, da outra.
  const row = createVerseRow({ ...result, ...versionField(result.version ?? version) }, result.bookName, result.bookId, result.chapter);
  entry.append(reference, row);
  const note = result.version ? `Este versículo está na ${spokenName(result.version)}, mas não na ${versionOf(version).sigla}.`
    : result.quote && `Na ${spokenName(result.quote.version)}: “${result.quote.text}”`;
  if (note) {
    const line = document.createElement('p');
    line.className = 'global-result-note';
    line.textContent = note;
    row.querySelector('.verse-text').after(line);
  }
  return entry;
}

/**
 * Cartão da passagem que a pessoa chamou pelo nome ("filho pródigo"): abre a leitura no começo dela.
 * @param {{title: string, bookId: string, chapter: number, verse: number}} passage Passagem (findKnownPassage).
 * @param {boolean} labeled Diz no cartão que é uma passagem conhecida (quando o quadro no alto não diz).
 * @returns {HTMLButtonElement} Cartão.
 */
function createPassageCard(passage, labeled) {
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'passage-card';
  const copy = document.createElement('span');
  copy.className = 'passage-card-copy';
  const lines = [['label', 'Passagem conhecida'], ['title', passage.title], ['place', knownPassageReference(passage, getBookName(passage.bookId))]];
  for (const [name, text] of labeled ? lines : lines.slice(1)) {
    const line = document.createElement('span');
    line.className = `passage-card-${name}`;
    line.textContent = text;
    copy.append(line);
  }
  const open = document.createElement('span');
  open.className = 'passage-card-open';
  open.textContent = 'Ler';
  card.append(copy, open);
  card.addEventListener('click', () => openVerse(passage.bookId, passage.chapter, passage.verse));
  return card;
}

/**
 * Cria uma linha de versículo sem interpretar texto externo como HTML.
 * No modo simples a linha fica limpa, como num livro: as ações (Favoritar, Marcar, Compartilhar,
 * com nome escrito) aparecem ao tocar no versículo ou no número dele.
 * @param {{number: number, text: string}} verse Versículo a exibir.
 * @param {string} bookName Nome do livro para a referência.
 * @param {string} bookId Livro do versículo.
 * @param {number} chapter Capítulo do versículo.
 * @param {{crossRefs?: boolean, glossary?: Array<object>}} [options] crossRefs: no leitor, mostra o botão
 *   de elo (passagens ligadas) e destaca o trecho aberto por uma ligação. Buscas, temas e favoritos não
 *   usam. glossary: palavras difíceis a sublinhar no texto (selectGlossaryLinks), só no leitor.
 * @returns {HTMLElement} Linha acessível com ações de favorito, marca-texto e anotação.
 */
function createVerseRow(verse, bookName, bookId = state.currentBookId, chapter = state.currentChapter, options = {}) {
  const row = document.createElement('article');
  const key = makeVerseKey(bookId, chapter, verse.number);
  const simple = state.simpleMode;
  row.className = 'verse-row';
  row.id = `verse-${bookId}-${chapter}-${verse.number}`;
  // Chave do versículo: o marca-texto pinta a linha no lugar, sem redesenhar o capítulo.
  row.dataset.verseKey = key;
  // Só no capítulo aberto: num resultado da busca, o número igual é de outro versículo.
  if (!state.globalSearch && state.focusedVerse === verse.number && bookId === state.currentBookId && chapter === state.currentChapter) {
    row.classList.add('is-focused');
  }

  // No modo simples o número é um botão que abre e fecha as ações (para quem usa teclado ou leitor de tela).
  const number = document.createElement(simple ? 'button' : 'span');
  number.className = 'verse-number';
  number.textContent = String(verse.number);

  const text = document.createElement('p');
  text.className = 'verse-text';
  if (options.glossary?.length) {
    // O texto guarda as palavras sublinhadas: o marca-texto redesenha o texto e elas continuam.
    glossaryTerms.set(text, { matches: options.glossary, verse: { bookId, chapter, number: verse.number, text: verse.text } });
  }
  renderVerseText(text, verse.text, state.highlights[key]?.color);

  const actions = document.createElement('div');
  actions.className = 'verse-actions';
  const reference = `${bookName} ${chapter}:${verse.number}`;

  const favoriteButton = document.createElement('button');
  favoriteButton.className = 'verse-action verse-favorite-action';
  favoriteButton.type = 'button';
  paintFavoriteButton(favoriteButton, state.favorites.some((item) => item.key === key), simple ? reference : null);
  favoriteButton.addEventListener('click', () => {
    const hadFocus = document.activeElement === favoriteButton;
    toggleFavorite(verse, bookName, bookId, chapter);
    paintFavoriteButton(favoriteButton, state.favorites.some((item) => item.key === key), simple ? reference : null);
    // Favoritar redesenha o capítulo: o foco do teclado volta para o coração da linha nova.
    if (hadFocus && favoriteButton.isConnected === false) {
      document.getElementById(row.id)?.querySelector?.('.verse-favorite-action')?.focus({ preventScroll: true });
    }
  });

  const highlightButton = createHighlightButton({
    key, bookId, bookName, chapter, number: verse.number, text: verse.text, ...versionField(verse.version),
  }, { labeled: simple });

  const shareButton = document.createElement('button');
  shareButton.className = 'verse-action';
  shareButton.type = 'button';
  setActionContent(shareButton, '↗', simple ? 'Compartilhar' : null);
  shareButton.setAttribute('aria-label', `Compartilhar ${reference}`);
  shareButton.addEventListener('click', () => {
    shareVerse({ bookId, bookName, chapter, number: verse.number, text: verse.text, ...versionField(verse.version) });
  });

  if (simple) {
    // Modo simples: só o essencial, com nome escrito. A linha abre e fecha pelo número ou pelo texto.
    actions.id = `acoes-${row.id}`;
    actions.append(favoriteButton, highlightButton, shareButton);
    const open = state.openVerseKey === key;
    row.classList.toggle('is-open', open);
    number.type = 'button';
    number.setAttribute('aria-expanded', String(open));
    number.setAttribute('aria-controls', actions.id);
    number.setAttribute('aria-label', `Versículo ${verse.number}: favoritar, marcar ou compartilhar`);
    number.addEventListener('click', () => setVerseActionsOpen(row, key, state.openVerseKey !== key));
    text.addEventListener('click', () => {
      // Quem está selecionando um trecho para copiar não quer abrir as ações.
      if (window.getSelection?.().toString().trim()) return;
      setVerseActionsOpen(row, key, state.openVerseKey !== key);
    });
    row.append(number, text, actions);
    return row;
  }

  const noteButton = document.createElement('button');
  noteButton.className = 'verse-action';
  noteButton.type = 'button';
  noteButton.textContent = state.notes[key] ? '▤' : '＋';
  noteButton.setAttribute('aria-label', state.notes[key] ? 'Editar anotação' : 'Adicionar anotação');
  noteButton.addEventListener('click', () => openNoteDialog(verse, bookName, bookId, chapter));

  const studyButton = document.createElement('button');
  studyButton.className = 'verse-action';
  studyButton.type = 'button';
  studyButton.textContent = '✦';
  studyButton.setAttribute('aria-label', `Estudar ${reference} com IA`);
  studyButton.addEventListener('click', () => openStudy({
    bookId, bookName, chapter, verse: { number: verse.number, text: verse.text }, ...versionField(verse.version),
  }));

  actions.append(favoriteButton, highlightButton, noteButton, shareButton, studyButton);
  if (options.crossRefs) {
    actions.append(createCrossRefButton(bookId, bookName, chapter, verse));
    markCrossRefTarget(row, text, bookId, chapter, verse.number);
  }
  row.append(number, text, actions);
  return row;
}

/**
 * Põe o ícone (e, no modo simples, o nome escrito) dentro de um botão de ação do versículo.
 * @param {HTMLElement} button Botão.
 * @param {string} icon Símbolo do botão.
 * @param {string|null} label Nome escrito ao lado do símbolo, ou null para só o símbolo.
 * @returns {void}
 */
function setActionContent(button, icon, label) {
  if (!label) {
    button.textContent = icon;
    return;
  }
  const glyph = document.createElement('span');
  glyph.className = 'verse-action-icon';
  glyph.setAttribute('aria-hidden', 'true');
  glyph.textContent = icon;
  const name = document.createElement('span');
  name.className = 'verse-action-label';
  name.textContent = label;
  button.classList.add('has-label');
  button.replaceChildren(glyph, name);
}

/**
 * Mostra no coração se o versículo está nos favoritos (símbolo, cor e nome acessível).
 * @param {HTMLElement} button Botão do coração.
 * @param {boolean} saved true se o versículo está nos favoritos.
 * @param {string|null} reference No modo simples, a referência (o botão ganha nome escrito); null no normal.
 * @returns {void}
 */
function paintFavoriteButton(button, saved, reference = null) {
  button.classList.toggle('is-saved', saved);
  button.setAttribute('aria-pressed', String(saved));
  if (reference) {
    // O nome acessível começa pelo nome escrito no botão (quem usa comando de voz fala o que vê).
    setActionContent(button, saved ? '♥' : '♡', saved ? 'Favorito' : 'Favoritar');
    button.setAttribute('aria-label', saved ? `Favorito: tirar ${reference} dos favoritos` : `Favoritar ${reference}`);
    return;
  }
  button.textContent = saved ? '♥' : '♡';
  button.setAttribute('aria-label', saved ? 'Remover dos favoritos' : 'Adicionar aos favoritos');
}

/**
 * Escreve o texto do versículo; marcado, ele vai dentro de <mark> com a cor escolhida. As palavras
 * difíceis guardadas para o parágrafo (glossaryTerms) viram botões sublinhados.
 * Todo texto entra com textContent (nada vira HTML).
 * @param {HTMLElement} element Parágrafo do versículo.
 * @param {string} text Texto do versículo.
 * @param {string|null|undefined} color Id da cor do marca-texto, ou vazio sem marca.
 * @returns {void}
 */
function renderVerseText(element, text, color) {
  const terms = glossaryTerms.get(element);
  const target = color ? document.createElement('mark') : element;
  if (color) {
    target.className = 'verse-mark';
    target.dataset.mark = color;
  }
  if (terms?.matches.length && terms.verse.text === text) {
    target.replaceChildren(...glossaryPieces(text, terms.matches, terms.verse));
  } else {
    target.textContent = text;
  }
  if (color) element.replaceChildren(target);
}

/**
 * Botão do marca-texto de um versículo: abre a paleta de cores logo abaixo dos botões.
 * Com o versículo marcado, o botão fica pintado da cor escolhida.
 * @param {{key: string, bookId: string, bookName: string, chapter: number, number: number, text: string}} verse Versículo.
 * @param {{labeled?: boolean}} [options] labeled: modo simples (nome escrito "Marcar"/"Marcado").
 * @returns {HTMLButtonElement} Botão.
 */
function createHighlightButton(verse, { labeled = false } = {}) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'verse-action verse-mark-action';
  // O marca-texto acha os botões do versículo por esta chave para repintar no lugar.
  button.dataset.markFor = verse.key;
  button.dataset.markRef = `${verse.bookName} ${verse.chapter}:${verse.number}`;
  if (labeled) button.dataset.labeled = 'true';
  button.setAttribute('aria-haspopup', 'true');
  button.setAttribute('aria-expanded', 'false');
  paintHighlightButton(button);
  button.addEventListener('click', () => toggleHighlightPalette(button, { label: button.dataset.markRef, verses: [verse] }));
  return button;
}

/**
 * Pinta o botão do marca-texto com a cor do versículo e atualiza o nome acessível.
 * @param {HTMLElement} button Botão criado por createHighlightButton.
 * @returns {void}
 */
function paintHighlightButton(button) {
  const color = state.highlights[button.dataset.markFor]?.color ?? null;
  const reference = button.dataset.markRef;
  const icon = document.createElement('span');
  icon.className = 'verse-mark-icon';
  icon.setAttribute('aria-hidden', 'true');
  if (button.dataset.labeled === 'true') {
    const name = document.createElement('span');
    name.className = 'verse-action-label';
    name.textContent = color ? 'Marcado' : 'Marcar';
    button.classList.add('has-label');
    button.replaceChildren(icon, name);
  } else {
    button.replaceChildren(icon);
  }
  if (color) {
    button.dataset.mark = color;
    button.setAttribute('aria-label', `Marcado de ${highlightLabel(color).toLowerCase()}: trocar ou tirar a cor de ${reference}`);
  } else {
    delete button.dataset.mark;
    button.setAttribute('aria-label', `Marcar ${reference} com uma cor`);
  }
}

/**
 * Procura a conversa do capítulo no arquivo BPM local (é ele que marca as falas de Jesus).
 * Só devolve a conversa quando o capítulo tem o botão "Conversa" (regras em src/conversation.mjs)
 * e quando o arquivo tem exatamente as mesmas palavras que a tela mostra no modo texto.
 * @param {string} bookId Livro.
 * @param {number} chapterNumber Capítulo.
 * @param {Array<{number: number, text: string}>} shownVerses Versículos mostrados no modo texto.
 * @returns {object|null} Resultado de analyzeChapter, ou null sem conversa.
 */
function findChapterConversation(bookId, chapterNumber, shownVerses) {
  // Só a BPM marca as falas de Jesus: nas outras versões o capítulo fica em texto.
  if (state.version !== DEFAULT_VERSION) {
    return null;
  }
  const book = Array.isArray(state.bpmBooks) ? state.bpmBooks.find((item) => item.id === bookId) : null;
  const corpusChapter = book?.chapters.find((item) => item.chapter === chapterNumber);
  if (!corpusChapter) {
    return null;
  }
  const result = analyzeChapter(bookId, corpusChapter.verses);
  if (!result.eligible) {
    return null;
  }
  if (!sameScriptureText(corpusChapter.verses, shownVerses)) {
    // Redação diferente da tela: é melhor ficar só no texto corrido do que mostrar outro texto.
    console.info(`[conversa] ${bookId} ${chapterNumber}: o arquivo local difere do texto mostrado; modo conversa desligado.`);
    return null;
  }
  return result;
}

/**
 * Mostra ou esconde o seletor "Texto" / "Conversa" e marca a opção ativa.
 * @param {boolean} available true quando o capítulo aberto tem conversa.
 * @returns {void}
 */
function renderReadingModeControl(available) {
  elements.readingMode.hidden = !available;
  const chat = available && state.readingMode === 'conversa';
  elements.readingModeText.setAttribute('aria-pressed', String(!chat));
  elements.readingModeChat.setAttribute('aria-pressed', String(chat));
}

/**
 * Desenha o capítulo como conversa: narração no centro, falas de Jesus à esquerda e
 * das outras pessoas à direita. Todo texto entra com textContent (nada vira HTML).
 * @param {{blocks: Array<object>}} conversation Conversa de analyzeChapter.
 * @param {string} bookName Nome do livro.
 * @param {number} chatFocus Botão da barra de ações que tinha o foco (-1 = nenhum).
 * @returns {void}
 */
function renderConversation(conversation, bookName, chatFocus = -1) {
  const content = document.createDocumentFragment();
  // Palavras difíceis nos pedaços, na ordem da leitura (rótulo antes do balão), como no modo texto.
  const pieces = conversation.blocks.flatMap((block) => [...(block.label ?? []), ...block.pieces]);
  const links = glossaryLinksFor(pieces.map((piece) => ({ text: piece.text, verse: piece.verse })));
  const glossary = links ? new Map(pieces.map((piece, index) => [piece, links[index]])) : null;
  for (const block of conversation.blocks) {
    if (block.kind === 'narration') {
      // Narração curta vira etiqueta centralizada; a longa, um bloco de texto.
      const narration = document.createElement('p');
      narration.className = `chat-narration chat-narration-${block.size}`;
      appendChatPieces(narration, block.pieces, glossary);
      content.append(narration);
      continue;
    }
    const turn = document.createElement('div');
    turn.className = `chat-turn chat-turn-${block.speaker}${block.continued ? ' is-continued' : ''}`;
    if (block.speakerName) {
      // Nome de quem fala, quando a frase da Bíblia não diz (ex.: "Ele lhes disse:"). Só para Jesus,
      // que o arquivo BPM marca com certeza.
      const name = document.createElement('p');
      name.className = 'chat-name';
      name.textContent = block.speakerName;
      turn.append(name);
    }
    if (block.label) {
      // Rótulo: a própria frase da Bíblia que apresenta a fala ("Disse-lhe Jesus:").
      // Frase longa aparece em letra normal (chat-label-long).
      const label = document.createElement('p');
      label.className = `chat-label${block.labelSize === 'long' ? ' chat-label-long' : ''}`;
      appendChatPieces(label, block.label, glossary);
      turn.append(label);
    }
    const bubble = document.createElement('p');
    bubble.className = `chat-bubble chat-bubble-${block.speaker}`;
    appendChatPieces(bubble, block.pieces, glossary);
    turn.append(bubble);
    content.append(turn);
  }
  elements.verseList.append(content);

  // Depois de favoritar ou anotar (o capítulo é redesenhado), a barra do versículo continua aberta.
  if (state.chatSelectedVerse !== null) {
    openChatActions(state.chatSelectedVerse, bookName, { focusIndex: chatFocus });
  }
}

/**
 * Coloca os pedaços de versículos em um bloco da conversa. O primeiro pedaço de cada
 * versículo leva o número, que é um botão para abrir as ações daquele versículo.
 * @param {HTMLElement} container Bloco (narração, rótulo ou balão).
 * @param {Array<{verse: number, text: string, startsVerse: boolean}>} pieces Pedaços.
 * @param {Map<object, Array<object>>|null} [glossary] Palavras difíceis a sublinhar em cada pedaço.
 * @returns {void}
 */
function appendChatPieces(container, pieces, glossary = null) {
  pieces.forEach((piece, index) => {
    if (index > 0) {
      container.append(' ');
    }
    if (piece.startsVerse) {
      const number = document.createElement('button');
      number.type = 'button';
      number.className = 'chat-verse';
      number.textContent = String(piece.verse);
      number.dataset.verse = String(piece.verse);
      number.setAttribute('aria-label', `Versículo ${piece.verse}: favoritar, anotar, compartilhar ou estudar`);
      number.setAttribute('aria-expanded', 'false');
      container.append(number);
    }
    const text = document.createElement('span');
    text.className = 'chat-piece';
    text.dataset.verse = String(piece.verse);
    if (piece.startsVerse) {
      // Mesmo id do modo texto: "abrir versículo" e a posição de leitura funcionam nos dois modos.
      text.id = `verse-${state.currentBookId}-${state.currentChapter}-${piece.verse}`;
    }
    if (state.focusedVerse === piece.verse) {
      text.classList.add('is-focused');
    }
    // Marca-texto: cada pedaço do versículo marcado leva a cor (o CSS pinta como no modo texto).
    const mark = state.highlights[makeVerseKey(state.currentBookId, state.currentChapter, piece.verse)]?.color;
    if (mark) {
      text.dataset.mark = mark;
    }
    const terms = glossary?.get(piece);
    if (terms?.length) {
      // A conta das medidas usa o versículo inteiro, não só o pedaço do balão.
      const verse = state.currentVerses.find((item) => item.number === piece.verse);
      text.replaceChildren(...glossaryPieces(piece.text, terms, {
        bookId: state.currentBookId, chapter: state.currentChapter, number: piece.verse, text: verse?.text ?? piece.text,
      }));
    } else {
      text.textContent = piece.text;
    }
    container.append(text);
  });
}

/**
 * Abre, abaixo do versículo, a barra com favoritar, anotar, compartilhar e estudar.
 * Os botões são os mesmos do modo texto (criados por createVerseRow), com o mesmo comportamento.
 * @param {number} verseNumber Versículo.
 * @param {string} bookName Nome do livro.
 * @param {{focusIndex?: number}} [options] focusIndex: botão da barra que recebe o foco (-1 = nenhum).
 * @returns {void}
 */
function openChatActions(verseNumber, bookName, { focusIndex = -1 } = {}) {
  closeChatActions();
  const verse = state.currentVerses.find((item) => item.number === verseNumber);
  const pieces = [...elements.verseList.querySelectorAll(`.chat-piece[data-verse="${verseNumber}"]`)];
  if (!verse || !pieces.length) {
    return;
  }
  state.chatSelectedVerse = verseNumber;
  for (const piece of pieces) {
    piece.classList.add('is-selected');
  }
  elements.verseList.querySelector(`.chat-verse[data-verse="${verseNumber}"]`)?.setAttribute('aria-expanded', 'true');

  const bar = document.createElement('div');
  bar.className = 'chat-actions';
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', `Ações de ${bookName} ${state.currentChapter}:${verseNumber}`);
  const title = document.createElement('span');
  title.className = 'chat-actions-title';
  title.textContent = `${bookName} ${state.currentChapter}:${verseNumber}`;
  // Reaproveita os botões do modo texto, com o elo das passagens ligadas (o texto é o da tela).
  const actions = createVerseRow(verse, bookName, state.currentBookId, state.currentChapter, { crossRefs: true })
    .querySelector('.verse-actions');
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'chat-actions-close';
  close.textContent = '×';
  close.setAttribute('aria-label', 'Fechar as ações do versículo');
  close.addEventListener('click', () => {
    closeChatActions();
    elements.verseList.querySelector(`.chat-verse[data-verse="${verseNumber}"]`)?.focus();
  });
  bar.append(title, actions, close);
  // A barra fica logo depois do bloco onde o versículo termina, para o versículo todo ficar acima.
  pieces.at(-1).closest('.chat-turn, .chat-narration').after(bar);
  if (focusIndex >= 0) {
    bar.querySelectorAll('button')[focusIndex]?.focus();
  }
}

/**
 * Fecha a barra de ações da conversa e tira o destaque do versículo.
 * @returns {void}
 */
function closeChatActions() {
  // A paleta do marca-texto pode estar dentro da barra que vai sair.
  closeHighlightPalette();
  state.chatSelectedVerse = null;
  for (const bar of elements.verseList.querySelectorAll('.chat-actions')) {
    bar.remove();
  }
  for (const piece of elements.verseList.querySelectorAll('.chat-piece.is-selected')) {
    piece.classList.remove('is-selected');
  }
  for (const number of elements.verseList.querySelectorAll('.chat-verse[aria-expanded="true"]')) {
    number.setAttribute('aria-expanded', 'false');
  }
}

/**
 * Posição do botão focado dentro da barra de ações da conversa (-1 quando o foco está fora).
 * @returns {number} Índice do botão.
 */
function findChatActionsFocus() {
  const active = document.activeElement;
  const bar = active?.closest?.('.chat-actions');
  return bar ? [...bar.querySelectorAll('button')].indexOf(active) : -1;
}

/**
 * Toque na conversa: o número ou o texto de um versículo abre (ou fecha) as ações dele.
 * @param {MouseEvent} event Clique.
 * @returns {void}
 */
function handleChatClick(event) {
  if (!elements.verseList.classList.contains('is-chat') || event.target.closest('.chat-actions')) {
    return;
  }
  const target = event.target.closest('[data-verse]');
  if (!target) {
    return;
  }
  const isNumber = target.matches('button');
  // Quem está selecionando texto para copiar não quer abrir a barra.
  if (!isNumber && String(window.getSelection?.() ?? '').trim()) {
    return;
  }
  const verseNumber = Number(target.dataset.verse);
  if (state.chatSelectedVerse === verseNumber) {
    closeChatActions();
    return;
  }
  // Pelo teclado (número do versículo), o foco vai para o primeiro botão da barra.
  openChatActions(verseNumber, getBookName(state.currentBookId), { focusIndex: isNumber && event.detail === 0 ? 0 : -1 });
}

/**
 * Troca entre "Texto" e "Conversa", guarda a escolha e mantém o mesmo versículo na tela.
 * @param {'texto'|'conversa'} mode Modo escolhido.
 * @returns {void}
 */
function setReadingMode(mode) {
  const next = resolveReadingMode(mode);
  if (next === state.readingMode) {
    return;
  }
  try {
    localStorage.setItem(READING_MODE_STORAGE_KEY, next);
  } catch (error) {
    // Sem armazenamento, a escolha vale só nesta visita.
    console.warn('[conversa] Não foi possível salvar o modo de leitura.', error);
  }
  state.chatSelectedVerse = null;
  keepReadingPosition(() => {
    state.readingMode = next;
    renderChapter();
  });
}

/**
 * Liga o seletor "Texto" / "Conversa": aplica a escolha salva e registra os eventos.
 * @returns {void}
 */
function initializeReadingMode() {
  let saved = null;
  try {
    saved = localStorage.getItem(READING_MODE_STORAGE_KEY);
  } catch {
    saved = null;
  }
  state.readingMode = resolveReadingMode(saved);

  elements.readingModeText.addEventListener('click', () => setReadingMode('texto'));
  elements.readingModeChat.addEventListener('click', () => setReadingMode('conversa'));
  elements.verseList.addEventListener('click', handleChatClick);
  // Esc fecha a barra de ações e devolve o foco ao número do versículo.
  elements.verseList.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || state.chatSelectedVerse === null) {
      return;
    }
    const verseNumber = state.chatSelectedVerse;
    closeChatActions();
    elements.verseList.querySelector(`.chat-verse[data-verse="${verseNumber}"]`)?.focus();
  });
  // Outra aba trocou o modo: acompanha.
  window.addEventListener('storage', (event) => {
    if (event.key !== READING_MODE_STORAGE_KEY && event.key !== null) {
      return;
    }
    const next = resolveReadingMode(event.newValue);
    if (next !== state.readingMode) {
      state.readingMode = next;
      state.chatSelectedVerse = null;
      if (state.currentVerses.length && !state.globalSearch) {
        renderChapter();
      }
    }
  });
}

/* ===================== Pergunte sobre o capítulo (IA guiada) ===================== */

/**
 * Diz se a IA pode ser usada nesta página (mesma regra do "Estudar com IA").
 * @returns {boolean} true quando há Firebase configurado ou servidor local.
 */
function isAskAvailable() {
  return STUDY_MODE !== 'unavailable';
}

/**
 * Liga o recurso: lê a chave e o consentimento guardados e registra os eventos.
 * @returns {void}
 */
function initializeAsk() {
  let saved = null;
  let consent = null;
  try {
    saved = localStorage.getItem(ASK_ENABLED_STORAGE_KEY);
    consent = localStorage.getItem(ASK_CONSENT_STORAGE_KEY);
  } catch {
    saved = null;
  }
  state.ask.enabled = resolveAskEnabled(saved);
  state.ask.consent = consent === 'sim';

  // Site sem IA configurada: nem a chave nem o campo aparecem.
  if (!isAskAvailable()) {
    elements.askSwitch.hidden = true;
    elements.askDock.hidden = true;
    return;
  }
  renderAskSwitch();

  elements.askSwitch.addEventListener('click', () => setAskEnabled(!state.ask.enabled));
  elements.askOpen.addEventListener('click', openAsk);
  elements.closeAsk.addEventListener('click', closeAsk);
  elements.askForm.addEventListener('submit', (event) => {
    event.preventDefault();
    sendAskQuestion(elements.askInput.value);
  });
  elements.askConsentAccept.addEventListener('click', acceptAskConsent);
  elements.askConsentDecline.addEventListener('click', () => {
    // Não envia; a pergunta fica no campo para a pessoa decidir depois.
    elements.askInput.value = state.ask.pendingQuestion;
    state.ask.pendingQuestion = '';
    elements.askConsent.hidden = true;
  });
  // Tocar fora do painel (no fundo escurecido) também fecha, como no "Como você está hoje?".
  elements.askDialog.addEventListener('click', (event) => {
    if (event.target !== elements.askDialog) {
      return;
    }
    const box = elements.askDialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) {
      closeAsk();
    }
  });
  // Outra aba mudou a chave: acompanha.
  window.addEventListener('storage', (event) => {
    if (event.key === ASK_ENABLED_STORAGE_KEY) {
      state.ask.enabled = resolveAskEnabled(event.newValue);
      renderAskSwitch();
      renderAskDock();
    }
  });
}

/**
 * Mostra a chave ligada ou desligada.
 * @returns {void}
 */
function renderAskSwitch() {
  elements.askSwitch.setAttribute('aria-checked', String(state.ask.enabled));
  elements.askSwitchState.textContent = state.ask.enabled ? 'Ligado' : 'Desligado';
}

/**
 * Mostra o campo fixo só com a chave ligada, a IA disponível e um capítulo aberto.
 * @returns {void}
 */
function renderAskDock() {
  // Modo simples: o campo de perguntas não aparece (a chave "Perguntas com IA" continua como estava).
  const visible = isAskAvailable() && state.ask.enabled && !state.simpleMode && !state.globalSearch
    && state.currentVerses.length > 0 && !state.listen.active;
  elements.askDock.hidden = !visible;
  if (visible) {
    elements.askOpenLabel.textContent = `Pergunte sobre ${getBookName(state.currentBookId)} ${state.currentChapter}…`;
  }
}

/**
 * Liga ou desliga o recurso pela chave e avisa o que mudou.
 * @param {boolean} enabled Novo estado.
 * @returns {void}
 */
function setAskEnabled(enabled) {
  state.ask.enabled = enabled;
  try {
    localStorage.setItem(ASK_ENABLED_STORAGE_KEY, enabled ? 'on' : 'off');
  } catch (error) {
    console.warn('[ask] Não foi possível salvar a chave das perguntas.', error);
  }
  if (!enabled) {
    // Desligado: cancela o que estiver em andamento e fecha o painel.
    state.ask.controller?.abort();
    closeAsk();
  }
  renderAskSwitch();
  renderAskDock();
  // Aviso curto ao lado da chave (também lido por leitores de tela).
  clearTimeout(state.ask.statusTimer);
  elements.askSwitchStatus.textContent = enabled
    ? 'Perguntas ligadas: o campo "Pergunte sobre este capítulo" fica no fim da tela.'
    : 'Perguntas desligadas: o campo sumiu e nada é enviado à IA.';
  state.ask.statusTimer = setTimeout(() => {
    elements.askSwitchStatus.textContent = '';
  }, 6000);
}

/**
 * Capítulo novo: cancela a pergunta em andamento, fecha o painel e começa outra conversa.
 * @param {string} chapterKey Livro e capítulo ("JON:4").
 * @returns {void}
 */
function resetAskForChapter(chapterKey) {
  if (state.ask.chapterKey === chapterKey) {
    return;
  }
  state.ask.controller?.abort();
  state.ask.controller = null;
  state.ask.chapterKey = chapterKey;
  state.ask.turns = [];
  state.ask.pendingQuestion = '';
  if (elements.askDialog.open) {
    elements.askDialog.close();
  }
}

/**
 * Referência do capítulo aberto, como aparece para a pessoa ("Jonas 4").
 * @returns {string} Referência.
 */
function askReference() {
  return `${getBookName(state.currentBookId)} ${state.currentChapter}`;
}

/**
 * Abre o painel de perguntas por cima da leitura.
 * @returns {void}
 */
function openAsk() {
  if (!state.ask.enabled || !isAskAvailable() || !state.currentVerses.length) {
    return;
  }
  const reference = askReference();
  elements.askTitle.textContent = `Pergunte sobre ${reference}`;
  elements.askContext.textContent = `Sobre ${reference} · texto da ${versionOf(state.version).sigla}`;
  elements.askFootnote.textContent = `Respostas da IA com base só neste capítulo (${versionOf(state.version).sigla}). Confira sempre no texto.`;
  elements.askInput.placeholder = `Pergunte sobre ${reference}…`;
  elements.askConsent.hidden = true;
  renderAskThread();
  elements.askDialog.showModal();
  // No computador o cursor já vai para o campo; no celular não, para o teclado não cobrir as sugestões.
  if (window.matchMedia?.('(pointer: fine)').matches) {
    elements.askInput.focus();
  }
}

/**
 * Fecha o painel; a conversa continua guardada enquanto o capítulo for o mesmo.
 * @returns {void}
 */
function closeAsk() {
  if (elements.askDialog.open) {
    elements.askDialog.close();
  }
}

/**
 * Envia uma pergunta (digitada ou tocada nas sugestões).
 * Na primeira vez, pede o consentimento antes de mandar qualquer coisa à IA.
 * @param {string} rawQuestion Pergunta.
 * @returns {Promise<void>}
 */
async function sendAskQuestion(rawQuestion) {
  const question = normalizeQuestion(rawQuestion);
  if (!question || state.ask.controller || !state.ask.enabled) {
    return;
  }
  if (!state.ask.consent) {
    state.ask.pendingQuestion = question;
    elements.askConsentText.textContent = `Para responder, sua pergunta e o texto de ${askReference()} são enviados ao Google (Gemini). Não escreva dados pessoais.`;
    elements.askConsent.hidden = false;
    elements.askConsentAccept.focus();
    return;
  }

  if (navigator.onLine === false) {
    // Sem internet: a pergunta aparece com o aviso e o "Tentar de novo" (quando a conexão voltar).
    state.ask.turns.push({ question, status: 'error', parsed: null, answerText: '', error: OFFLINE_AI_MESSAGE });
    elements.askInput.value = '';
    renderAskThread();
    return;
  }
  const chapterKey = state.ask.chapterKey;
  const history = buildAskHistory(state.ask.turns);
  const turn = { question, status: 'loading', parsed: null, answerText: '', error: '' };
  state.ask.turns.push(turn);
  elements.askInput.value = '';
  const controller = new AbortController();
  state.ask.controller = controller;
  renderAskThread();

  // Vai SÓ o capítulo aberto, a pergunta e as duas últimas perguntas da conversa.
  const data = {
    reference: askReference(),
    text: state.currentVerses.map((verse) => `${verse.number} ${verse.text}`).join('\n'),
    question,
    history,
    // Versão do capítulo (só quando não é a BPM): o pedido diz à IA em que tradução está.
    ...versionField(state.version),
  };
  try {
    const result = requestFirebaseStudy
      ? await requestFirebaseStudy.ask(data, controller.signal)
      : await requestLocalAnswer(data, fetch, controller.signal);
    const parsed = parseAskAnswer(result.answer);
    if (!parsed.sections.length) {
      throw new Error('A IA não trouxe uma resposta. Tente de novo.');
    }
    turn.parsed = parsed;
    turn.answerText = answerToPlainText(parsed);
    turn.status = 'done';
  } catch (error) {
    if (error?.name === 'AbortError') {
      // Cancelado (capítulo trocado ou chave desligada): a pergunta some.
      state.ask.turns = state.ask.turns.filter((item) => item !== turn);
    } else {
      turn.status = 'error';
      turn.error = error?.message || 'Não foi possível responder agora.';
    }
  } finally {
    if (state.ask.controller === controller) {
      state.ask.controller = null;
    }
  }
  // Só redesenha se a pessoa ainda está no mesmo capítulo.
  if (state.ask.chapterKey === chapterKey) {
    renderAskThread();
  }
}

/**
 * A pessoa concordou: guarda o consentimento e envia a pergunta que estava esperando.
 * @returns {void}
 */
function acceptAskConsent() {
  state.ask.consent = true;
  try {
    localStorage.setItem(ASK_CONSENT_STORAGE_KEY, 'sim');
  } catch (error) {
    console.warn('[ask] Não foi possível salvar o consentimento.', error);
  }
  elements.askConsent.hidden = true;
  const question = state.ask.pendingQuestion;
  state.ask.pendingQuestion = '';
  sendAskQuestion(question);
}

/**
 * Desenha a conversa do capítulo: perguntas, respostas (com versículos tocáveis), carregando
 * ou erro, e as sugestões. Todo texto da IA entra com textContent (nada vira HTML).
 * @returns {void}
 */
function renderAskThread() {
  const content = document.createDocumentFragment();
  if (!state.ask.turns.length) {
    const empty = document.createElement('p');
    empty.className = 'ask-empty';
    empty.textContent = `Pergunte o que quiser sobre ${askReference()}. A IA responde com base só neste capítulo e mostra os versículos.`;
    content.append(empty);
  }
  for (const turn of state.ask.turns) {
    const block = document.createElement('div');
    block.className = 'ask-turn';
    const question = document.createElement('p');
    question.className = 'ask-question';
    question.textContent = turn.question;
    block.append(question);

    if (turn.status === 'loading') {
      const loading = document.createElement('p');
      loading.className = 'ask-loading';
      loading.textContent = 'Lendo o capítulo e pensando…';
      block.append(loading);
    } else if (turn.status === 'error') {
      const error = document.createElement('div');
      error.className = 'ask-error';
      const message = document.createElement('p');
      message.textContent = turn.error;
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.className = 'text-button';
      retry.textContent = 'Tentar de novo';
      retry.addEventListener('click', () => {
        state.ask.turns = state.ask.turns.filter((item) => item !== turn);
        sendAskQuestion(turn.question);
      });
      error.append(message, retry);
      block.append(error);
    } else {
      block.append(createAskAnswer(turn.parsed));
    }
    content.append(block);
  }
  // Sugestões no fim da conversa: rolam junto e não tiram espaço da resposta.
  content.append(createAskSuggestions());
  elements.askThread.replaceChildren(content);
  // Rolagem: esperando resposta, mostra o fim (pergunta e "pensando"); com resposta nova,
  // mostra o começo dela, para ler de cima para baixo.
  const turnsShown = elements.askThread.querySelectorAll('.ask-turn');
  const lastTurn = turnsShown[turnsShown.length - 1];
  if (state.ask.controller || !lastTurn) {
    elements.askThread.scrollTop = state.ask.controller ? elements.askThread.scrollHeight : 0;
  } else {
    elements.askThread.scrollTop = Math.max(0, lastTurn.offsetTop - 4);
  }
  const busy = Boolean(state.ask.controller);
  elements.askSend.disabled = busy;
  elements.askInput.disabled = busy;
}

/**
 * Cria o cartão da resposta: seções (No texto, Contexto, Para pensar) e versículos citados
 * como botões que levam até o versículo na leitura.
 * @param {{sections: Array<{title: string|null, paragraphs: Array<Array<object>>}>}} parsed Resposta lida.
 * @returns {HTMLElement} Cartão da resposta.
 */
function createAskAnswer(parsed) {
  const answer = document.createElement('div');
  answer.className = 'ask-answer';
  for (const section of parsed.sections) {
    if (section.title) {
      const title = document.createElement('p');
      title.className = 'ask-section-title';
      title.textContent = section.title;
      answer.append(title);
    }
    for (const segments of section.paragraphs) {
      const paragraph = document.createElement('p');
      for (const segment of segments) {
        if (segment.type === 'text') {
          paragraph.append(segment.text);
          continue;
        }
        // Versículo de outro ponto do capítulo aberto (ou de outro capítulo do mesmo livro).
        const exists = segment.chapter !== state.currentChapter
          || state.currentVerses.some((verse) => verse.number === segment.verse);
        if (!exists) {
          paragraph.append(`[${segment.label}]`);
          continue;
        }
        const ref = document.createElement('button');
        ref.type = 'button';
        ref.className = 'ask-ref';
        ref.textContent = segment.label;
        ref.setAttribute('aria-label', `Ir para ${getBookName(state.currentBookId)} ${segment.label}`);
        ref.addEventListener('click', () => goToAskReference(segment));
        paragraph.append(ref);
      }
      answer.append(paragraph);
    }
  }
  return answer;
}

/**
 * Sugestões: perguntas fixas no começo; depois de cada resposta, as que a IA mandou junto.
 * Enquanto a IA responde, ficam escondidas.
 * @returns {HTMLElement} Grupo de botões de sugestão.
 */
function createAskSuggestions() {
  const group = document.createElement('div');
  group.className = 'ask-suggestions';
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', 'Sugestões de perguntas');
  const busy = Boolean(state.ask.controller);
  const last = [...state.ask.turns].reverse().find((turn) => turn.status === 'done');
  const suggestions = busy ? [] : pickSuggestions(last?.parsed?.suggestions ?? [], state.ask.turns.map((turn) => turn.question));
  group.append(...suggestions.map((text) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'ask-suggestion';
    button.textContent = text;
    button.addEventListener('click', () => sendAskQuestion(text));
    return button;
  }));
  return group;
}

/**
 * Toque num versículo citado: fecha o painel e leva até ele (destacado) na leitura.
 * A conversa continua guardada se for o mesmo capítulo.
 * @param {{chapter: number, verse: number}} reference Versículo citado.
 * @returns {void}
 */
function goToAskReference(reference) {
  closeAsk();
  if (reference.chapter === state.currentChapter) {
    state.focusedVerse = reference.verse;
    renderChapter();
    requestAnimationFrame(scrollToFocusedVerse);
    return;
  }
  loadChapter(state.currentBookId, reference.chapter, { focusVerse: reference.verse });
}

/**
 * Exibe uma mensagem dentro da área de leitura sem criar conteúdo HTML.
 * @param {string} message Texto de estado.
 * @returns {void}
 */
function renderEmptyVerses(message) {
  const empty = document.createElement('p');
  empty.className = 'empty-state';
  empty.textContent = message;
  elements.verseList.replaceChildren(empty);
}

/**
 * Guarda somente o texto exibido, sem incluir anotações ou outros dados locais.
 */
function openStudy(target) {
  state.studyTarget = target;
  state.studyBack = null;
  state.studyLinks = null;
  // Versículo sozinho: "versículo a fundo" (frase por frase). Capítulo: o estudo de sempre.
  const isVerse = Boolean(target.verse);
  elements.cancelStudy.textContent = 'Cancelar';
  leaveStudyReading();
  elements.studyReference.textContent = target.verse
    ? `${target.bookName} ${target.chapter}:${target.verse.number}`
    : `${target.bookName} ${target.chapter}`;
  elements.studyPassage.textContent = target.verse
    ? target.verse.text
    : target.currentVerses.map((verse) => `${verse.number} ${verse.text}`).join('\n');
  elements.studyConsent.checked = false;
  elements.studyConsent.disabled = false;
  elements.generateStudy.disabled = true;
  elements.studyStatus.textContent = '';
  elements.studyResult.textContent = '';
  elements.studyAdjust.open = false;
  renderStudyChoice();
  if (STUDY_MODE === 'unavailable') {
    // Site publicado sem o Firebase configurado: explica e não deixa enviar.
    elements.studyConsent.disabled = true;
    elements.studyStatus.textContent = 'O estudo por IA não está configurado neste site.';
  }
  // Versículo já estudado: abre o que está guardado, sem internet e sem pedir à IA.
  const saved = findStudy(state.studies, target);
  if (saved) showSavedStudy(saved);
  elements.studyDialog.showModal();
  if (saved || !isVerse) return;
  // Outra aba pode ter guardado este versículo agora há pouco: confere o aparelho, sem atrasar a janela.
  refreshStudies().then(() => {
    const found = findStudy(state.studies, target);
    const untouched = state.studyTarget === target && !state.studyController && !state.studyOpen
      && !elements.studyConsent.checked;
    if (found && untouched) showSavedStudy(found);
  });
}

function closeStudy() {
  // Invalida respostas antigas antes de fechar ou trocar de capítulo.
  state.studyVersion += 1;
  state.studyController?.abort();
  state.studyController = null;
  state.studyTarget = null;
  state.studyOpen = null;
  state.studyBack = null;
  setSermonWriting(false);
  if (elements.studyShareDialog.open) elements.studyShareDialog.close();
  if (elements.studyDialog.open) elements.studyDialog.close();
}

/* ---------- Ajustar: estudo pessoal (padrão) ou mini pregação ---------- */

/**
 * Cria os botões de escolha de culto e de minutos (uma vez, ao iniciar).
 * @returns {void}
 */
function buildStudyChoices() {
  const choice = (name, value, text) => {
    const label = document.createElement('label');
    label.className = 'study-choice';
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = name;
    input.value = value;
    const caption = document.createElement('span');
    caption.textContent = text;
    label.append(input, caption);
    return label;
  };
  elements.studyKinds.replaceChildren(
    choice('study-kind', PERSONAL_KIND, 'Estudo pessoal'),
    ...SERMON_KINDS.map(({ id, label }) => choice('study-kind', id, label)),
  );
  elements.studyMinutes.replaceChildren(
    ...SERMON_MINUTES.map((minutes) => choice('study-minutes', String(minutes), String(minutes))),
  );
}

/**
 * Muda a escolha de culto e minutos do versículo aberto.
 * @param {{kind: string, minutes: number}|null} choice Escolha, ou null para o estudo pessoal.
 * @returns {void}
 */
function setStudyChoice(choice) {
  const { sermon: _previous, ...target } = state.studyTarget;
  const sermon = cleanSermonChoice(choice);
  if (sermon) state.sermonMinutes = sermon.minutes;
  state.studyTarget = { ...target, ...(sermon ? { sermon } : {}) };
  renderStudyChoice();
}

/**
 * Lê os botões marcados e aplica a escolha.
 * @returns {void}
 */
function readStudyChoice() {
  if (!state.studyTarget?.verse || state.studyController) return;
  const kind = elements.studyKinds.querySelector('input:checked')?.value ?? PERSONAL_KIND;
  const minutes = Number(elements.studyMinutes.querySelector('input:checked')?.value ?? state.sermonMinutes);
  setStudyChoice(kind === PERSONAL_KIND ? null : { kind, minutes });
}

/**
 * Ajusta os textos da janela à escolha: título, explicação, botão, tamanho e o que já está guardado.
 * @returns {void}
 */
function renderStudyChoice() {
  const target = state.studyTarget;
  const isVerse = Boolean(target?.verse);
  const sermon = target?.sermon ?? null;
  elements.studyAdjust.hidden = !isVerse || STUDY_MODE === 'unavailable';
  elements.studyTitle.textContent = sermon ? 'Mini pregação' : isVerse ? 'Versículo a fundo' : 'Estudar passagem';
  if (sermon) {
    elements.studyIntro.textContent = 'A IA escreve uma mini pregação sobre este versículo, em texto corrido, para falar em voz alta. Leia antes, confira na Bíblia e mude o que for preciso: a palavra final é sua.';
  } else {
    elements.studyIntro.textContent = isVerse
      ? 'A IA explica este versículo parte por parte, sem inventar. Os versículos ao redor vão junto só para ela saber quem fala e o que está acontecendo; as passagens ligadas a ele, para ela escolher as ligações na Bíblia.'
      : 'Prepare um estudo com apoio da inteligência artificial. Leia as informações abaixo antes de continuar.';
  }
  elements.studyConsentText.textContent = sermon
    ? 'Concordo em enviar esta passagem ao Google para escrever a pregação.'
    : 'Concordo em enviar esta passagem ao Google para gerar o estudo.';
  // Pregação que parou no meio: o botão continua de onde ela estava.
  const draft = sermon ? startedDraft(target) : null;
  if (draft) elements.generateStudy.textContent = 'Continuar a pregação';
  else if (sermon) elements.generateStudy.textContent = 'Escrever pregação';
  else elements.generateStudy.textContent = isVerse ? 'Explicar versículo' : 'Gerar estudo';
  if (!isVerse) {
    elements.studySermons.hidden = true;
    return;
  }

  elements.studyAdjustValue.textContent = sermon ? sermonLabel(sermon) : 'Estudo pessoal, tamanho padrão';
  elements.studyKinds.querySelector(`[value="${sermon?.kind ?? PERSONAL_KIND}"]`).checked = true;
  elements.studyMinutes.querySelector(`[value="${sermon?.minutes ?? state.sermonMinutes}"]`).checked = true;
  elements.studyKindHint.textContent = sermon
    ? sermonKind(sermon.kind).hint
    : 'O estudo de sempre, em cinco partes, para ler com calma.';
  elements.studyMinutesField.hidden = !sermon;
  elements.studySizeHint.hidden = !sermon;
  if (sermon) {
    elements.studySizeHint.textContent = `Cerca de ${formatNumber(sermonWords(sermon.minutes))} palavras. Quanto maior, mais demora.`;
  }

  // Aviso: o que acontece com o que já está guardado.
  if (draft) {
    elements.studyStatus.textContent = `Esta pregação parou na parte ${draft.done} de ${sermonParts(draft.minutes)}. Ela continua daí.`;
  } else if (findStudy(state.studies, target)) {
    elements.studyStatus.textContent = sermon
      ? 'A pregação nova vai ficar no lugar da que está guardada.'
      : 'A explicação nova vai ficar no lugar da que está guardada.';
  } else {
    elements.studyStatus.textContent = '';
  }
  renderStudySermons();
}

/**
 * Rascunho com alguma coisa escrita (só o plano ainda não é nada para mostrar).
 * @param {object} target Versículo com o culto e os minutos.
 * @returns {object|null} Rascunho, ou null.
 */
function startedDraft(target) {
  const draft = state.sermonDrafts.get(studyId(target));
  return draft?.done ? draft : null;
}

/**
 * Botões das mini pregações já guardadas do versículo aberto.
 * @returns {void}
 */
function renderStudySermons() {
  const sermons = state.studyTarget?.verse ? findSermons(state.studies, state.studyTarget) : [];
  elements.studySermons.hidden = !sermons.length;
  elements.studySermonsList.replaceChildren(...sermons.map((item) => {
    const button = createTextButton(sermonLabel(item.sermon), () => {
      if (state.studyController) return;
      state.studyTarget = studyTarget(item);
      renderStudyChoice();
      showSavedStudy(item);
      elements.sendStudy.focus({ preventScroll: true });
    });
    button.className = 'secondary-button';
    button.setAttribute('aria-label', `Abrir a pregação guardada: ${sermonLabel(item.sermon)}`);
    return button;
  }));
}

/* ---------- Estudo guardado: abrir de novo, copiar e enviar ---------- */

/**
 * Lê de novo os estudos do aparelho (outra aba pode ter mudado) e atualiza a contagem e a lista.
 * @returns {Promise<void>}
 */
async function refreshStudies() {
  setStudies(await loadStudies());
}

/**
 * Troca a lista de estudos na memória e redesenha o que depende dela.
 * @param {Array<object>} studies Estudos.
 * @returns {void}
 */
function setStudies(studies) {
  state.studies = studies;
  renderSavedTabs();
  if (state.activeView === 'favorites' && state.savedTab === 'estudos') renderStudies();
}

/**
 * Volta a janela do estudo para o formulário (avisos, passagem e consentimento).
 * @returns {void}
 */
function leaveStudyReading() {
  state.studyOpen = null;
  elements.studyDialog.classList.remove('is-reading');
  elements.studyBar.hidden = true;
  elements.studyBarStatus.textContent = '';
}

/**
 * Mostra um versículo a fundo pronto para ler: some o formulário e aparece a barra de enviar e copiar.
 * @param {object} item Estudo (src/saved-studies.mjs).
 * @param {{reopened: boolean}} options reopened: veio do aparelho (não foi feito agora).
 * @returns {void}
 */
function enterStudyReading(item, { reopened }) {
  state.studyOpen = { item, reopened };
  if (item.sermon) renderSermonResult(readSermon(item), { reopened });
  else renderStudyResult(item.study);
  elements.studyDialog.classList.add('is-reading');
  elements.studyBar.hidden = false;
  elements.studyBarStatus.textContent = '';
  elements.studyDialog.scrollTop = 0;
}

/**
 * Abre um estudo guardado na janela, com as passagens ligadas e os artigos da época em que foi feito.
 * @param {object} item Estudo guardado.
 * @returns {void}
 */
function showSavedStudy(item) {
  const target = state.studyTarget;
  state.studyLinks = item.refs.length ? { target, refs: item.refs } : null;
  state.studyWiki = { target, articles: item.articles };
  elements.studyStatus.textContent = '';
  enterStudyReading(item, { reopened: true });
}

/**
 * "Gerar uma explicação nova": volta ao formulário, porque cada envio ao Google pede autorização.
 * O estudo guardado só é trocado quando o novo fica pronto; o botão da esquerda volta para ele.
 * @returns {void}
 */
function startNewStudy() {
  state.studyBack = state.studyOpen?.item ?? null;
  leaveStudyReading();
  elements.studyResult.replaceChildren();
  elements.studyConsent.checked = false;
  elements.generateStudy.disabled = true;
  elements.cancelStudy.textContent = state.studyBack?.sermon ? 'Voltar à pregação' : 'Voltar ao estudo';
  renderStudyChoice();
  elements.studyDialog.scrollTop = 0;
  elements.studyConsent.focus();
}

/**
 * "Fazer uma mini pregação" (no estudo pronto) e "Mudar o culto ou o tempo" (na pregação pronta): volta
 * ao formulário com "Ajustar" aberto. O que já está guardado continua guardado.
 * @returns {void}
 */
function startNewSermon() {
  startNewStudy();
  if (!state.studyTarget.sermon) setStudyChoice({ kind: SERMON_KINDS[0].id, minutes: state.sermonMinutes });
  elements.studyAdjust.open = true;
  elements.studyAdjust.scrollIntoView({ block: 'start' });
  elements.studyKinds.querySelector('input:checked').focus({ preventScroll: true });
}

/**
 * Botão da esquerda do formulário: volta ao estudo guardado, quando há um, ou fecha a janela.
 * @returns {void}
 */
function cancelStudy() {
  // Pregação sendo escrita, ou parada por um erro: volta ao formulário. O que já saiu fica no rascunho.
  if (elements.studyDialog.classList.contains('is-writing')) {
    state.studyVersion += 1;
    state.studyController?.abort();
    state.studyController = null;
    setSermonWriting(false);
    elements.studyResult.replaceChildren();
    elements.studyConsent.disabled = false;
    elements.generateStudy.disabled = !elements.studyConsent.checked;
    renderStudyChoice();
    elements.studyDialog.scrollTop = 0;
    elements.generateStudy.focus();
    return;
  }
  // O estudo de onde a pessoa veio (mesmo que o navegador não tenha deixado guardar), ou o guardado.
  const saved = state.studyBack ?? findStudy(state.studies, state.studyTarget);
  if (!saved) {
    closeStudy();
    return;
  }
  // Pedido em andamento: descarta a resposta e solta o formulário.
  state.studyVersion += 1;
  state.studyController?.abort();
  state.studyController = null;
  state.studyBack = null;
  elements.studyConsent.disabled = false;
  state.studyTarget = studyTarget(saved);
  renderStudyChoice();
  showSavedStudy(saved);
  elements.sendStudy.focus();
}

/**
 * Guarda no aparelho o estudo que acabou de sair e avisa na barra se deu certo.
 * @param {object} item Estudo.
 * @returns {Promise<void>}
 */
async function keepStudy(item) {
  const studies = await saveStudy(item);
  if (studies) {
    // Um estudo novo do mesmo versículo dispensa o "Desfazer" do antigo.
    if (state.removedStudy?.item.id === item.id) state.removedStudy = null;
    setStudies(studies);
  } else {
    console.warn('[study] Não foi possível guardar o estudo neste navegador.');
  }
  if (state.studyOpen?.item !== item) return;
  elements.studyBarStatus.textContent = studies
    ? `✓ ${item.sermon ? 'Guardada' : 'Guardado'} em Favoritos, na aba Estudos`
    : `Este navegador não deixou guardar ${item.sermon ? 'a pregação' : 'o estudo'}. Copie o texto para não perder.`;
}

/**
 * Endereço que abre o app direto no versículo do estudo.
 * @param {object} item Estudo.
 * @returns {string} Endereço.
 */
function studyLink(item) {
  return `${appBaseUrl()}?versiculo=${item.bookId}.${item.chapter}.${item.number}`;
}

/**
 * Copia um texto.
 * @param {string} text Texto.
 * @returns {Promise<boolean>} true se copiou.
 */
async function copyStudyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (error) {
    console.warn('[study] O navegador não deixou copiar o texto.', error);
    return false;
  }
}

/**
 * "Copiar texto" da barra: o estudo inteiro. Se o navegador não deixar, abre a janela de envio com o
 * texto pronto para selecionar.
 * @returns {Promise<void>}
 */
async function copyOpenStudy() {
  const item = state.studyOpen?.item;
  if (!item) return;
  const text = formatStudyText(item, { link: studyLink(item) });
  if (await copyStudyText(text)) {
    if (state.studyOpen?.item === item) elements.studyBarStatus.textContent = `✓ Texto ${item.sermon ? 'da pregação' : 'do estudo'} copiado`;
    return;
  }
  if (state.studyOpen?.item !== item) return;
  openStudyShare(item);
  elements.studyShareOptions.querySelector('[value="inteiro"]').checked = true;
  renderStudyShare();
  showManualStudyText(text);
}

/**
 * Abre a janela "Enviar o estudo".
 * @param {object} item Estudo.
 * @returns {void}
 */
function openStudyShare(item) {
  state.studyShare = item;
  // Espaço que não quebra: a referência não fica partida em duas linhas.
  elements.studyShareTitle.textContent = `Enviar ${item.sermon ? 'a pregação' : 'o estudo'} de ${studyReference(item).replace(/ /g, '\u00a0')}`;
  // Pregação: o mais comum é mandar o texto inteiro. Sem a mensagem em uma frase, só existe ele.
  const summaryOption = elements.studyShareOptions.querySelector('[value="resumo"]');
  summaryOption.closest('.study-share-option').hidden = Boolean(item.sermon) && !item.sermon.truth;
  elements.studyShareOptions.querySelector(`[value="${item.sermon ? 'inteiro' : 'resumo'}"]`).checked = true;
  elements.studyShareSummaryText.textContent = item.sermon
    ? 'O versículo e a mensagem em uma frase. Bom para mandar num grupo.'
    : 'O versículo, o sentido e o “Para hoje”. Bom para mandar num grupo.';
  elements.studyShareFullTitle.textContent = item.sermon ? 'A pregação inteira' : 'O estudo inteiro';
  elements.studyShareFullText.textContent = item.sermon ? 'O texto todo, para falar ou guardar. Mensagem longa.' : 'Todas as partes, em texto. Mensagem longa.';
  // Cartão de imagem: o versículo e o "Para hoje" (ou o sentido, se a IA não deu a aplicação).
  const section = studyCardSection(item);
  elements.studyShareImageOption.hidden = !section;
  elements.studyShareImageText.textContent = item.sermon
    ? 'O versículo com a mensagem, para status e stories.'
    : section?.title === 'Para hoje'
      ? 'O versículo com o “Para hoje”, para status e stories.'
      : 'O versículo com o sentido dele, para status e stories.';
  renderStudyShare();
  elements.studyShareDialog.showModal();
}

/**
 * O que está escolhido na janela de envio.
 * @returns {'resumo'|'inteiro'|'imagem'} Opção.
 */
function studyShareKind() {
  return elements.studyShareOptions.querySelector('input:checked')?.value ?? 'resumo';
}

/**
 * Ajusta o botão, a dica e a prévia à opção escolhida e ao que o navegador sabe fazer.
 * @returns {void}
 */
function renderStudyShare() {
  const item = state.studyShare;
  if (!item) return;
  const image = studyShareKind() === 'imagem';
  const canSendText = typeof navigator.share === 'function';
  elements.studyShareStatus.textContent = '';
  elements.studyShareManual.hidden = true;
  elements.studySharePreview.hidden = true;
  elements.studyShareSend.disabled = false;
  if (!image) {
    elements.studyShareSend.textContent = canSendText ? 'Escolher para quem enviar' : 'Copiar para enviar';
    elements.studyShareHint.textContent = canSendText
      ? 'Abre a lista de aplicativos do aparelho, como o WhatsApp. Suas anotações nunca vão junto.'
      : 'Depois é só colar na conversa ou no e-mail. Suas anotações nunca vão junto.';
    return;
  }
  elements.studyShareHint.textContent = 'Suas anotações nunca vão junto.';
  const ready = state.studyImage?.item === item ? state.studyImage : null;
  if (!ready) {
    // O menu de envio só abre logo depois do toque: a imagem fica pronta antes, e o botão espera por ela.
    elements.studyShareSend.disabled = true;
    elements.studyShareSend.textContent = 'Preparando a imagem...';
    prepareStudyImage(item);
    return;
  }
  elements.studySharePreview.src = ready.url;
  elements.studySharePreview.alt = `Prévia da imagem de ${studyReference(item)}`;
  elements.studySharePreview.hidden = false;
  elements.studyShareSend.textContent = canShareImage(ready.file) ? 'Escolher para quem enviar' : 'Baixar a imagem';
}

/**
 * Desenha o cartão de imagem do estudo.
 * @param {object} item Estudo.
 * @returns {Promise<void>}
 */
async function prepareStudyImage(item) {
  const version = ++state.studyImageVersion;
  try {
    const { blob, file } = await createStudyShareCard({ ...item, section: studyCardSection(item) });
    if (version !== state.studyImageVersion || state.studyShare !== item) return;
    releaseStudyImage();
    state.studyImage = { item, file, url: URL.createObjectURL(blob) };
    if (studyShareKind() === 'imagem') renderStudyShare();
  } catch (error) {
    console.error('[study] Não foi possível preparar a imagem do estudo.', error);
    if (version !== state.studyImageVersion || studyShareKind() !== 'imagem') return;
    elements.studyShareSend.textContent = 'Imagem indisponível';
    elements.studyShareStatus.textContent = 'Não foi possível preparar a imagem. Envie o resumo em texto.';
  }
}

/**
 * Solta a imagem da memória.
 * @returns {void}
 */
function releaseStudyImage() {
  if (state.studyImage) URL.revokeObjectURL(state.studyImage.url);
  state.studyImage = null;
}

/**
 * Mostra o texto numa caixa para a pessoa selecionar e copiar.
 * @param {string} text Texto.
 * @returns {void}
 */
function showManualStudyText(text) {
  elements.studyShareText.value = text;
  elements.studyShareManual.hidden = false;
  elements.studyShareHint.textContent = '';
  elements.studyShareStatus.textContent = 'Este navegador não deixou copiar sozinho. Selecione o texto abaixo e copie.';
  elements.studyShareText.focus();
  elements.studyShareText.select();
}

/**
 * Botão principal da janela de envio: abre o menu do aparelho; sem ele, copia o texto ou baixa a imagem.
 * @returns {Promise<void>}
 */
async function sendStudy() {
  const item = state.studyShare;
  if (!item) return;
  const kind = studyShareKind();
  try {
    if (kind === 'imagem') {
      const image = state.studyImage?.item === item ? state.studyImage : null;
      if (!image) return;
      if (canShareImage(image.file)) {
        await navigator.share({ files: [image.file] });
        elements.studyShareDialog.close();
      } else {
        downloadFile(image.file);
        elements.studyShareStatus.textContent = 'Imagem baixada. Anexe à sua mensagem.';
      }
      return;
    }
    const canSend = typeof navigator.share === 'function';
    // Asteriscos viram negrito no WhatsApp; no texto copiado, ficam de fora.
    const text = formatStudyText(item, { kind, link: studyLink(item), bold: canSend });
    if (canSend) {
      await navigator.share({ text });
      elements.studyShareDialog.close();
    } else if (await copyStudyText(text)) {
      elements.studyShareStatus.textContent = '✓ Texto copiado. Cole na conversa.';
    } else {
      showManualStudyText(text);
    }
  } catch (error) {
    // Fechou o menu do aparelho sem escolher ninguém: não é erro.
    if (error?.name === 'AbortError') return;
    console.error('[study] Não foi possível abrir o menu de envio.', error);
    if (kind === 'imagem') {
      elements.studyShareStatus.textContent = 'Não foi possível abrir o menu de envio. Tente de novo ou envie o resumo em texto.';
    } else {
      showManualStudyText(formatStudyText(item, { kind, link: studyLink(item) }));
      elements.studyShareStatus.textContent = 'Não foi possível abrir o menu de envio. Selecione o texto abaixo e copie.';
    }
  }
}

/**
 * Envia a passagem pelo caminho disponível nesta página (Firebase ou servidor local).
 * @param {{reference: string, text: string}} data Passagem autorizada.
 * @param {AbortSignal} signal Cancelamento ao fechar o diálogo.
 * @returns {Promise<{study: string}>} Estudo gerado.
 */
function requestStudy(data, signal) {
  if (requestFirebaseStudy) {
    return requestFirebaseStudy(data, signal);
  }
  return requestLocalStudy(data, fetch, signal);
}

/**
 * Cria parágrafos de texto puro para manter o conteúdo do modelo inerte.
 * @param {HTMLElement} container Elemento que recebe os parágrafos.
 * @param {string} text Conteúdo textual da seção.
 * @param {{quotes?: boolean, references?: Array<object>|null, verseText?: string}} [options] Destaques e o versículo estudado.
 * @returns {void}
 */
function appendStudyParagraphs(container, text, { quotes = false, references = null, verseText = '' } = {}) {
  // Parágrafos separados por linha em branco; em "Frase por frase", cada linha também é um trecho.
  // Em "Ligações na Bíblia", cada linha que começa com uma referência também é uma ligação.
  const paragraphs = quotes
    ? splitPhraseParagraphs(text)
    : text.split(references ? /\n\s*\n|\n/ : /\n\s*\n/).map((part) => part.trim()).filter(Boolean);
  for (const paragraphText of paragraphs) {
    const paragraph = document.createElement('p');
    // “trecho” — explicação: o trecho vira uma linha de destaque e a explicação segue abaixo.
    // As aspas de falas dentro do versículo são tratadas em readStudyPiece (src/study-ui.mjs).
    const quote = quotes ? readStudyPiece(paragraphText, verseText) : null;
    // Referência — explicação: a referência vira um botão que abre a passagem no leitor.
    const found = references ? readLeadingReference(paragraphText, state.books) : null;
    if (found) {
      paragraph.className = 'study-link-piece';
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'study-link-ref';
      button.textContent = found.text;
      button.setAttribute('aria-label', `Abrir ${found.text} no leitor`);
      const position = references.length;
      references.push(found);
      button.addEventListener('click', () => openStudyReference(references, position));
      // Como no leitor de ligações: a referência numa linha e a explicação logo abaixo.
      const explanation = document.createElement('span');
      explanation.className = 'study-link-text';
      explanation.textContent = found.rest;
      paragraph.append(button, explanation);
    } else if (quote) {
      paragraph.className = 'study-piece';
      const excerpt = document.createElement('span');
      excerpt.className = 'study-quote';
      excerpt.textContent = quote.excerpt;
      paragraph.append(excerpt, quote.explanation);
    } else {
      paragraph.textContent = paragraphText;
    }
    container.append(paragraph);
  }
}

/**
 * Cartão "Ligações na Bíblia" do estudo de versículo: selo dizendo de onde vieram as passagens,
 * nota sobre a fonte e botão para ver todas as passagens ligadas (quando a lista foi junto).
 * @param {HTMLElement} card Cartão da parte.
 * @param {HTMLElement} heading Título do cartão (o selo vai logo abaixo).
 * @param {Array<object>} found Referências lidas no começo de cada ligação.
 * @returns {void}
 */
function decorateStudyLinks(card, heading, found) {
  const links = state.studyLinks?.target === state.studyTarget ? state.studyLinks : null;
  if (!links) return;
  const total = links.refs.length;
  const fromList = found.length > 0
    && found.every((ref) => links.refs.some((listed) => crossRefsOverlap(ref, listed)));
  const badge = document.createElement('p');
  badge.className = 'study-link-badge';
  if (total === 1) {
    badge.textContent = fromList ? 'Tirada da passagem ligada' : 'Com apoio da passagem ligada';
  } else {
    badge.textContent = fromList ? `Escolhidas entre as ${total} passagens ligadas` : `Com apoio das ${total} passagens ligadas`;
  }
  heading.after(badge);
  const note = document.createElement('p');
  note.className = 'study-link-note';
  note.textContent = `A lista de passagens ligadas vem da OpenBible.info; a escolha e a explicação são da IA.${found.length ? ' Toque numa referência para abrir no leitor.' : ''}`;
  const all = document.createElement('button');
  all.type = 'button';
  all.className = 'secondary-button study-link-all';
  all.textContent = total === 1 ? 'Ver a passagem ligada' : `Ver as ${total} passagens ligadas`;
  const target = links.target;
  all.addEventListener('click', () => openCrossRefs({
    bookId: target.bookId, bookName: target.bookName, chapter: target.chapter,
    verse: { number: target.verse.number, text: target.verse.text }, ...versionField(target.version),
  }));
  card.append(note, all);
}

/**
 * Abre no leitor uma referência citada no estudo, com a barra para voltar ao versículo estudado.
 * @param {Array<{book: string, chapter: number, verse: number, text: string}>} found Referências do cartão.
 * @param {number} index Referência tocada.
 * @returns {void}
 */
function openStudyReference(found, index) {
  const target = state.studyTarget;
  if (!target?.verse || !target.bookId) return;
  const origin = {
    bookId: target.bookId, bookName: target.bookName, chapter: target.chapter,
    verse: { number: target.verse.number, text: target.verse.text },
  };
  startCrossRefTrail(origin, found.map((ref) => ({ ref, label: ref.text })), index);
}

/**
 * Versículos de um capítulo. Usa o da tela quando é o mesmo (mesmo texto e mesma versão que a pessoa leu); senão, o
 * arquivo da versão pedida (BPM quando ela não vem).
 * @param {{bookId?: string, chapter: number, version?: string}} place Capítulo.
 * @returns {Promise<Array<{number: number, text: string}>>} Versículos, ou [] se o capítulo não existir.
 */
async function readChapterVerses({ bookId, chapter, version = DEFAULT_VERSION }) {
  if (!bookId) return [];
  if (bookId === state.currentBookId && chapter === state.currentChapter
      && version === state.version && state.currentVerses.length) {
    return state.currentVerses;
  }
  // A BPM já lida para a busca serve: não lê o arquivo de novo.
  const books = version === DEFAULT_VERSION && state.bpmBooks.length ? state.bpmBooks : await getVersionBooks(version);
  return books.find((book) => book.id === bookId)
    ?.chapters.find((item) => item.chapter === chapter)?.verses ?? [];
}

/**
 * Trecho ao redor do versículo, do mesmo capítulo, para a IA situá-lo ("versículo a fundo"), na versão do versículo.
 * @param {{bookId?: string, chapter: number, verse: {number: number}, version?: string}} target Versículo escolhido.
 * @param {boolean} [forPlan] Trecho maior, para o plano da mini pregação (planPassage).
 * @returns {Promise<Array<{number: number, text: string}>>} Até 5 versículos antes e depois, ou [] se não achar.
 */
async function findVerseSurroundings(target, forPlan = false) {
  let verses = [];
  try {
    verses = await readChapterVerses(target);
  } catch (error) {
    // Sem o arquivo local, o estudo segue só com o versículo (o pedido avisa a IA).
    console.warn('[study] Trecho ao redor indisponível; o versículo vai sozinho.', error);
  }
  const index = verses.findIndex((verse) => verse.number === target.verse.number);
  if (index < 0) return [];
  if (forPlan) return planPassage(verses, target.verse.number, MAX_VERSE_CONTEXT_LENGTH);
  return verses
    .slice(Math.max(0, index - VERSE_CONTEXT_RADIUS), index + VERSE_CONTEXT_RADIUS + 1)
    .map(({ number, text }) => ({ number, text }));
}

/**
 * Renderiza o retorno da IA em cartões de leitura sem interpretar conteúdo como HTML.
 * @param {string} study Texto integral devolvido pelo modelo.
 * @returns {void}
 */
function renderStudyResult(study) {
  const fragment = document.createDocumentFragment();
  const heading = document.createElement('header');
  heading.className = 'study-result-heading';
  const kicker = document.createElement('p');
  kicker.className = 'study-result-kicker';
  const target = state.studyTarget;
  kicker.textContent = target?.verse ? 'VERSÍCULO A FUNDO' : 'ESTUDO DA PASSAGEM';
  const title = document.createElement('h3');
  title.textContent = target?.verse
    ? `${target.bookName} ${target.chapter}:${target.verse.number}, parte por parte`
    : 'Seu estudo bíblico';
  const summary = document.createElement('p');
  summary.className = 'study-result-summary';
  const reopened = target?.verse && state.studyOpen?.reopened ? state.studyOpen.item : null;
  if (reopened) {
    const date = studyDateLabel(reopened.createdAt);
    summary.textContent = `Você estudou este versículo ${/^\d/.test(date) ? `em ${date}` : date}.`;
  } else {
    summary.textContent = target?.verse
      ? 'Cada trecho do versículo explicado, com o que vem antes e depois.'
      : 'Organizado em partes para facilitar a leitura e a reflexão.';
  }
  heading.append(kicker, title, summary);
  if (target?.verse && STUDY_MODE !== 'unavailable') {
    heading.append(createStudyActions([
      ...(reopened ? [['Gerar uma explicação nova', startNewStudy]] : []),
      ['Fazer uma mini pregação', startNewSermon],
    ]));
  }
  fragment.append(heading);

  // Versículo a fundo: recria a parte "Frase por frase" se a IA esqueceu o título, e passagem já citada
  // nela não volta nas Ligações.
  const sections = target?.verse ? readVerseStudy(study, target.verse.text) : splitStudySections(study);
  for (const [index, section] of sections.entries()) {
    const card = document.createElement('article');
    card.className = section.title === 'Oração'
      ? 'study-section-card study-prayer-card'
      : 'study-section-card';
    const cardHeading = document.createElement('div');
    cardHeading.className = 'study-section-heading';
    const number = document.createElement('span');
    number.className = 'study-section-number';
    number.textContent = String(index + 1).padStart(2, '0');
    const sectionTitle = document.createElement('h4');
    sectionTitle.textContent = section.title;
    cardHeading.append(number, sectionTitle);
    card.append(cardHeading);

    const isLinks = section.title === 'Ligações na Bíblia' && Boolean(target?.verse);
    const studyRefs = [];
    if (section.text) {
      const copy = document.createElement('div');
      copy.className = 'study-section-copy';
      // Em "Frase por frase", o trecho citado no começo de cada parágrafo ganha destaque.
      // Em "Ligações na Bíblia", a referência do começo de cada ligação abre a passagem no leitor.
      appendStudyParagraphs(copy, section.text, {
        quotes: section.title === 'Frase por frase',
        references: isLinks ? studyRefs : null,
        verseText: target?.verse?.text ?? '',
      });
      card.append(copy);
    }
    if (isLinks) decorateStudyLinks(card, cardHeading, studyRefs);

    for (const subsection of section.subsections) {
      const subsectionBlock = document.createElement('section');
      subsectionBlock.className = 'study-subsection';
      const subsectionTitle = document.createElement('h5');
      subsectionTitle.textContent = subsection.title;
      const subsectionCopy = document.createElement('div');
      subsectionCopy.className = 'study-section-copy';
      appendStudyParagraphs(subsectionCopy, subsection.text);
      subsectionBlock.append(subsectionTitle, subsectionCopy);
      card.append(subsectionBlock);
    }
    fragment.append(card);
  }

  const sources = createStudySources();
  if (sources) fragment.append(sources);
  if (target?.verse) {
    // Na leitura, os avisos do formulário somem: este fica no fim do estudo.
    const care = document.createElement('p');
    care.className = 'study-care-note';
    care.textContent = 'Explicação feita com IA, que pode errar. Confira com a Bíblia.';
    fragment.append(care);
  }
  elements.studyResult.replaceChildren(fragment);
}

/**
 * Botões do cabeçalho de um estudo pronto.
 * @param {Array<[string, () => void]>} actions Texto e ação de cada um.
 * @returns {HTMLElement} Faixa de botões.
 */
function createStudyActions(actions) {
  const box = document.createElement('div');
  box.className = 'study-result-actions';
  box.append(...actions.map(([text, action]) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'secondary-button study-renew';
    button.textContent = text;
    button.addEventListener('click', action);
    return button;
  }));
  return box;
}

/**
 * Mostra a mini pregação: título, mensagem em uma frase, texto corrido e, na célula, as perguntas.
 * @param {object} sermon Pregação lida (readSermon), ou o que já saiu dela.
 * @param {{reopened?: boolean, writing?: boolean}} options reopened: veio do aparelho; writing: ainda está sendo escrita.
 * @returns {void}
 */
function renderSermonResult(sermon, { reopened = false, writing = false }) {
  const fragment = document.createDocumentFragment();
  const target = state.studyTarget;
  const reference = `${target.bookName} ${target.chapter}:${target.verse.number}`;
  const line = (tag, className, text) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    element.textContent = text;
    return element;
  };
  const heading = document.createElement('header');
  heading.className = 'study-result-heading';
  heading.append(
    line('p', 'study-result-kicker', `MINI PREGAÇÃO · ${sermonKind(target.sermon.kind).label.toLocaleUpperCase('pt-BR')}`),
    line('h3', '', sermon.title || `Mini pregação em ${reference}`),
  );
  if (writing) {
    heading.append(line('p', 'study-result-summary', reference));
  } else {
    // O tempo mostrado é o do texto que saiu, e não o pedido: a IA pode escrever menos.
    const size = `${reference} · cerca de ${sermon.minutes} ${sermon.minutes === 1 ? 'minuto' : 'minutos'} de fala (${formatNumber(sermon.words)} palavras)`;
    heading.append(line('p', 'study-result-summary', size));
    if (sermon.minutes < target.sermon.minutes * 0.8) {
      heading.append(line('p', 'study-result-summary', `Saiu mais curta do que os ${target.sermon.minutes} minutos pedidos.`));
    }
    const date = reopened ? studyDateLabel(state.studyOpen.item.createdAt) : '';
    if (date) heading.append(line('p', 'study-result-summary', `Escrita ${/^\d/.test(date) ? `em ${date}` : date}.`));
    if (STUDY_MODE !== 'unavailable') heading.append(createStudyActions([['Mudar o culto ou o tempo', startNewSermon]]));
  }
  fragment.append(heading);

  if (sermon.truth) {
    const truth = document.createElement('p');
    truth.className = 'sermon-truth';
    truth.append(line('strong', '', 'A mensagem em uma frase'), line('span', '', sermon.truth));
    fragment.append(truth);
  }
  const card = document.createElement('article');
  card.className = 'study-section-card sermon-card';
  const copy = document.createElement('div');
  copy.className = 'study-section-copy sermon-copy';
  copy.append(...sermon.paragraphs.map((paragraph) => {
    const element = document.createElement('p');
    // O que é lido da Bíblia ganha uma barra ao lado: quem prega vê onde a leitura começa e onde termina.
    element.append(...splitBibleReading(paragraph).map(({ text, bible }) => (bible ? line('span', 'sermon-bible', text) : text)));
    return element;
  }));
  card.append(copy);
  fragment.append(card);

  if (sermon.questions.length) {
    const talk = document.createElement('article');
    talk.className = 'study-section-card sermon-questions';
    const list = document.createElement('ol');
    list.append(...sermon.questions.map((question) => line('li', '', question)));
    talk.append(line('h4', '', 'Para conversar'), list);
    fragment.append(talk);
  }
  if (!writing) {
    const sources = createStudySources();
    if (sources) fragment.append(sources);
    fragment.append(line('p', 'study-care-note', 'Pregação feita com IA, que pode errar. Leia antes e confira com a Bíblia.'));
  }
  elements.studyResult.replaceChildren(fragment);
}

/**
 * Crédito dos artigos da Wikipédia que foram junto no pedido (a licença CC BY-SA pede), com links.
 * Diz "consultados": a IA recebe os resumos e escolhe o que aproveitar.
 * @returns {HTMLElement|null} Bloco, ou null quando nenhum artigo foi junto.
 */
function createStudySources() {
  const wiki = state.studyWiki?.target === state.studyTarget ? state.studyWiki : null;
  if (!wiki?.articles.length) return null;
  const link = (text, href) => {
    const anchor = document.createElement('a');
    anchor.textContent = text;
    anchor.href = href;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    return anchor;
  };
  const box = document.createElement('section');
  box.className = 'study-sources';
  const title = document.createElement('h4');
  title.textContent = wiki.articles.length === 1 ? 'Artigo da Wikipédia consultado' : 'Artigos da Wikipédia consultados';
  const list = document.createElement('ul');
  for (const article of wiki.articles) {
    const item = document.createElement('li');
    item.append(link(article.title, article.url));
    list.append(item);
  }
  const note = document.createElement('p');
  note.append(
    'A IA recebeu o resumo deles para conferir lugares, épocas e costumes. A explicação é da IA. Texto da Wikipédia sob a licença ',
    link('CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/deed.pt-br'),
    '.',
  );
  box.append(title, list, note);
  return box;
}

/**
 * Busca na Wikipédia os artigos sobre os nomes do versículo, o livro e o trecho ao redor.
 * Nunca atrasa o estudo além do limite de src/wiki.mjs nem o impede: sem resposta, segue sem artigos.
 * @param {object} target Versículo escolhido.
 * @param {Array<{number: number, text: string}>} surrounding Trecho ao redor.
 * @param {string} bpm O mesmo versículo na BPM (vazio para quem já lê a BPM).
 * @param {AbortSignal} signal Cancelamento.
 * @returns {Promise<string>} Resumos para o pedido (vazio sem artigos).
 */
async function findStudyWiki(target, surrounding, bpm, signal) {
  const articles = await wikiStore.forVerse({
    bookId: target.bookId, chapter: target.chapter, verse: target.verse.number, text: target.verse.text, bpm, surrounding,
    // Na pregação, o artigo do livro só atrapalha: fala de autoria e data, e isso ia parar na abertura.
    withBook: !target.sermon,
  }, signal);
  if (signal.aborted) return '';
  state.studyWiki = { target, articles };
  return formatWikiArticles(articles);
}

/** Tempo máximo esperando o arquivo da BPM: quase sempre ele já está na memória. */
const STUDY_BPM_TIMEOUT_MS = 4000;

/**
 * O mesmo versículo na BPM, quando a pessoa lê outra versão: serve para achar os nomes da Wikipédia e a
 * nota do que a tradução deixou de fora. Vem do arquivo do aparelho; sem ele, o estudo segue.
 * @param {{bookId?: string, chapter: number, verse: {number: number, text: string}, version?: string}} target Versículo escolhido.
 * @returns {Promise<string>} Texto da BPM, ou vazio.
 */
async function findStudyBpm(target) {
  if (!target.bookId || (target.version ?? DEFAULT_VERSION) === DEFAULT_VERSION) return '';
  let timer;
  try {
    const books = await Promise.race([
      getLocalCorpus(),
      new Promise((resolve, reject) => { timer = setTimeout(() => reject(new Error('demorou')), STUDY_BPM_TIMEOUT_MS); }),
    ]);
    const verses = books.find((book) => book.id === target.bookId)
      ?.chapters.find((chapter) => chapter.chapter === target.chapter)?.verses;
    return findSameVerse(target.verse.text, verses, target.verse.number);
  } catch (error) {
    console.warn('[study] Versículo na BPM indisponível; o estudo segue sem a comparação.', error);
    return '';
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Liga ou desliga a tela de escrita da pregação: some o formulário e fica o andamento, com o texto
 * aparecendo a cada parte.
 * @param {boolean} on Ligar?
 * @returns {void}
 */
function setSermonWriting(on) {
  elements.studyDialog.classList.toggle('is-writing', on);
  elements.studyProgress.hidden = true;
  if (on) {
    elements.cancelStudy.textContent = 'Parar';
    elements.studyDialog.scrollTop = 0;
    // O botão tocado some: o foco do teclado vai para "Parar".
    elements.cancelStudy.focus({ preventScroll: true });
  } else {
    elements.cancelStudy.textContent = state.studyBack
      ? (state.studyBack.sermon ? 'Voltar à pregação' : 'Voltar ao estudo')
      : 'Cancelar';
  }
}

/**
 * Mostra o que já saiu da pregação e qual parte está sendo escrita.
 * @param {object} draft Rascunho (src/sermon.mjs).
 * @returns {void}
 */
function showSermonProgress(draft) {
  const steps = stepsFor(draft.minutes);
  // O primeiro pedaço da barra é o plano.
  elements.studyProgress.hidden = false;
  elements.studyProgress.max = steps.length + 1;
  elements.studyProgress.value = draft.planned ? draft.done + 1 : 0;
  if (draft.done >= steps.length) return;
  const early = draft.done ? ' Você já pode ler o começo.' : '';
  if (!draft.planned) elements.studyStatus.textContent = 'Montando o plano da pregação e conferindo com a Bíblia... Pode levar um ou dois minutos.';
  // O texto veio, mas não soou como conversa: a IA diz de outro jeito, uma vez só.
  else if (draft.tuning) elements.studyStatus.textContent = 'Acertando o jeito de falar... Pode levar mais um minuto.';
  // Um modelo melhor escreve tudo de uma vez; sem ele, sai um trecho por pedido.
  else if (draft.whole) elements.studyStatus.textContent = `Escrevendo ${draft.done ? 'o resto da pregação' : 'a pregação inteira'}...${early} Pode levar um ou dois minutos.`;
  else elements.studyStatus.textContent = `Escrevendo ${steps[draft.done].name} (${draft.done + 1} de ${steps.length})...${early}`;
  if (draft.done) renderSermonResult(draft, { writing: true });
}

/**
 * Espera a cota por minuto da IA, com contagem na tela. Para na hora se a pessoa cancelar.
 * @param {number} seconds Segundos.
 * @param {AbortSignal} signal Cancelamento.
 * @returns {Promise<void>}
 */
function waitForQuota(seconds, signal) {
  return new Promise((resolve, reject) => {
    let left = seconds;
    const tick = () => { elements.studyStatus.textContent = `A IA pediu uma pausa. A pregação continua sozinha em ${left} segundos...`; };
    const timer = window.setInterval(() => {
      left -= 1;
      if (left > 0) return tick();
      window.clearInterval(timer);
      signal.removeEventListener('abort', cancel);
      return resolve();
    }, 1000);
    const cancel = () => {
      window.clearInterval(timer);
      reject(new DOMException('Pregação cancelada.', 'AbortError'));
    };
    if (signal.aborted) cancel();
    else {
      signal.addEventListener('abort', cancel, { once: true });
      tick();
    }
  });
}

/**
 * Segura a tela acesa enquanto a pregação é escrita: com ela apagada, o celular pode parar o pedido.
 * @returns {Promise<() => void>} Função que solta a tela.
 */
async function holdScreen() {
  try {
    const lock = await navigator.wakeLock?.request('screen');
    return () => lock?.release().catch(() => {});
  } catch {
    // Sem permissão ou bateria baixa: segue do mesmo jeito.
    return () => {};
  }
}

/** Versículos de cada passagem citada no plano que vão com a conferência. */
const QUOTED_VERSES = 8;

/**
 * Passagens citadas numa linha do plano da pregação, com o texto da versão lida. A IA pode citar uma passagem
 * que não existe ou que não diz aquilo: com o texto na mão, o app confere e lê a Bíblia de verdade.
 * @param {string} text Linha do plano.
 * @param {string|undefined} version Versão do versículo.
 * @returns {Promise<Array<{reference: string, text: string}>>} Passagens que existem ("Mateus 5:14-16" e o texto).
 */
async function findQuotedPassages(text, version) {
  const refs = splitIntroText(text, state.books).filter(({ type }) => type === 'ref');
  if (!refs.length) return [];
  const books = await getVersionBooks(version ?? DEFAULT_VERSION);
  return refs.flatMap((ref) => {
    const { verses } = introPassage(books, ref, QUOTED_VERSES);
    if (!verses.length) return [];
    // O nome do livro como no app ("Salmos"), e os versículos que vieram mesmo.
    const [first, last] = [verses[0], verses.at(-1)];
    const range = first.number === last.number || first.chapter !== last.chapter ? '' : `-${last.number}`;
    return [{
      reference: `${getBookName(ref.bookId)} ${first.chapter}:${first.number}${range}`,
      text: verses.map((verse) => verse.text).join(' '),
    }];
  });
}

/**
 * O que o app sabe sobre quem fala no versículo: a tabela de src/voices.mjs e a marcação das falas de Jesus, que
 * só o arquivo da BPM traz (vale para as outras versões, que têm os mesmos versículos).
 * @param {{bookId?: string, chapter: number, verse: {number: number}}} target Versículo.
 * @returns {Promise<{line: string, jesus: boolean}>} Frase pronta (ou vazia) e se é Jesus quem fala.
 */
async function findVoice(target) {
  const place = { bookId: target.bookId, chapter: target.chapter, verse: target.verse.number };
  try {
    const { verses } = introPassage(await getLocalCorpus(), place, 1);
    return readVoice({ ...place, jesus: Boolean(verses[0]?.parts?.some((part) => part.jesus)) });
  } catch (error) {
    console.info('[pregação] Sem a marcação das falas de Jesus.', error.message);
    return readVoice(place);
  }
}

/**
 * O que a introdução do livro já diz sobre quem escreveu, para quem e em que situação. Vai com o plano da
 * pregação. Sem ela, a pregação sai do mesmo jeito.
 * @param {{bookId?: string, chapter: number}} target Versículo.
 * @returns {Promise<string>} Texto curto, ou vazio.
 */
async function findBookFacts(target) {
  try {
    return introFacts((await loadIntros()).get(target.bookId), target.chapter);
  } catch (error) {
    console.info('[pregação] Sem a introdução do livro.', error.message);
    return '';
  }
}

/**
 * Escreve a mini pregação, uma parte por pedido, e guarda o rascunho a cada parte pronta.
 * @param {object} target Versículo com o culto e os minutos.
 * @param {(sermon: object) => Promise<{study: string}>} send Envia uma parte à IA.
 * @param {() => boolean} isCurrent A janela ainda espera por esta pregação?
 * @param {AbortSignal} signal Cancelamento.
 * @param {Array<{number: number, text: string}>} surrounding Trecho do capítulo, de onde o app lê o antes e o depois.
 * @returns {Promise<object|null>} Pregação pronta para guardar, ou null se o versículo veio incompleto.
 */
async function writeTargetSermon(target, send, isCurrent, signal, surrounding) {
  const id = studyId(target);
  const reference = `${target.bookName} ${target.chapter}:${target.verse.number}`;
  const draft = state.sermonDrafts.get(id) ?? createDraft(target.sermon);
  if (isCurrent()) showSermonProgress(draft);
  const releaseScreen = await holdScreen();
  try {
    const done = await writeSermon({
      draft,
      request: send,
      verseText: target.verse.text,
      reference,
      verses: surrounding,
      voice: await findVoice(target),
      book: await findBookFacts(target),
      lookup: (text) => findQuotedPassages(text, target.version),
      wait: async (seconds) => {
        await waitForQuota(seconds, signal);
        if (isCurrent()) showSermonProgress(state.sermonDrafts.get(id) ?? draft);
      },
      onPart: (current) => {
        // Mesmo com a janela fechada, o que já saiu não se perde.
        state.sermonDrafts.set(id, current);
        if (isCurrent()) showSermonProgress(current);
      },
    });
    state.sermonDrafts.delete(id);
    return createStudy({
      target,
      study: joinSermonText(done),
      articles: state.studyWiki?.articles,
      sermon: { ...target.sermon, title: done.title, truth: done.truth },
    });
  } finally {
    releaseScreen();
  }
}

async function generateStudy() {
  if (STUDY_MODE === 'unavailable') return;
  if (!state.studyTarget || elements.studyConsent.checked !== true || state.studyController) return;
  if (navigator.onLine === false) {
    elements.studyStatus.textContent = OFFLINE_AI_MESSAGE;
    return;
  }
  const version = ++state.studyVersion;
  const controller = new AbortController();
  state.studyController = controller;
  elements.generateStudy.disabled = true;
  elements.studyConsent.disabled = true;
  const target = state.studyTarget;
  if (target.sermon) setSermonWriting(true);
  elements.studyStatus.textContent = target.verse ? 'Lendo o versículo e o que vem ao redor...' : 'Gerando estudo...';
  elements.studyResult.replaceChildren();
  try {
    // Versículo: junta até 5 versículos antes e depois, do mesmo capítulo, só para situar,
    // e as passagens ligadas a ele (a IA escolhe nelas as "Ligações na Bíblia").
    const [surrounding, bpm] = target.verse
      ? await Promise.all([findVerseSurroundings(target), findStudyBpm(target)])
      : [[], ''];
    if (version !== state.studyVersion) return;
    state.studyLinks = null;
    state.studyWiki = null;
    // As duas buscas ao mesmo tempo: a Wikipédia não atrasa quem já tem as ligações guardadas.
    const [links, wiki] = target.verse
      ? await Promise.all([findStudyLinks(target), findStudyWiki(target, surrounding, bpm, controller.signal)])
      : ['', ''];
    if (version !== state.studyVersion) return;
    // Nota do app, só quando o versículo tem uma palavra ou um trecho das listas de src/bpm-notes.mjs.
    const note = target.verse
      ? formatVerseNote(findVerseNote({ bookId: target.bookId, chapter: target.chapter, verse: target.verse.number, text: target.verse.text, bpm }))
      : '';
    // Só o plano da pregação lê mais do capítulo: ele precisa saber quem fala com quem.
    const planSurrounding = target.sermon ? await findVerseSurroundings(target, true) : [];
    if (version !== state.studyVersion) return;
    const sendWith = (surrounding, sermon) => runStudy({ ...target, surrounding, links, wiki, note, sermon, consent: true },
      (data) => requestStudy(data, controller.signal));
    // O plano e o texto inteiro leem mais do capítulo; o passo sozinho, só o que está perto.
    const send = (sermon) => sendWith((sermon?.part === 0 || sermon?.until) && planSurrounding.length ? planSurrounding : surrounding, sermon);
    if (target.sermon) {
      const sermon = await writeTargetSermon(target, send, () => version === state.studyVersion, controller.signal, planSurrounding);
      // Terminou com a janela fechada: guarda assim mesmo, porque a pessoa pediu e autorizou.
      if (version !== state.studyVersion) {
        if (sermon) keepStudy(sermon);
        return;
      }
      if (!sermon) throw new Error('Não foi possível montar a pregação deste versículo.');
      finishSermon(sermon);
      return;
    }
    const result = await send();
    if (version !== state.studyVersion) return;
    const item = target.verse ? createStudy({
      target,
      study: result.study,
      refs: state.studyLinks?.refs,
      articles: state.studyWiki?.articles,
    }) : null;
    if (item) {
      // Versículo a fundo: abre para ler e fica guardado sozinho.
      elements.studyStatus.textContent = '';
      state.studyBack = null;
      enterStudyReading(item, { reopened: false });
      // O botão "Explicar versículo" sumiu: o foco do teclado vai para "Enviar".
      elements.sendStudy.focus({ preventScroll: true });
      keepStudy(item);
    } else {
      renderStudyResult(result.study);
      elements.studyStatus.textContent = 'Estudo gerado. Confira as informações.';
    }
  } catch (error) {
    if (version !== state.studyVersion) return;
    if (target.sermon) showSermonError(target, error);
    else elements.studyStatus.textContent = error.name === 'AbortError' ? 'Estudo cancelado.' : error.message;
  } finally {
    if (version === state.studyVersion) {
      state.studyController = null;
      elements.studyConsent.disabled = false;
      elements.generateStudy.disabled = !elements.studyConsent.checked;
    }
  }
}

/**
 * Pregação pronta: abre para ler, sem tirar a pessoa do ponto em que ela já estava lendo, e guarda.
 * @param {object} item Pregação.
 * @returns {void}
 */
function finishSermon(item) {
  const textTop = () => elements.studyResult.querySelector('.sermon-copy')?.getBoundingClientRect().top ?? 0;
  const reading = elements.studyDialog.scrollTop > 0;
  const before = textTop();
  state.studyBack = null;
  setSermonWriting(false);
  elements.studyStatus.textContent = '';
  enterStudyReading(item, { reopened: false });
  if (reading) elements.studyDialog.scrollTop += textTop() - before;
  elements.sendStudy.focus({ preventScroll: true });
  keepStudy(item);
}

/**
 * Pregação que parou por um erro: mostra o que já saiu e deixa continuar da mesma parte.
 * @param {object} target Versículo com o culto e os minutos.
 * @param {Error} error Erro do pedido.
 * @returns {void}
 */
function showSermonError(target, error) {
  const draft = startedDraft(target);
  const message = sermonErrorMessage(error.message);
  // Sem nada escrito, volta ao formulário.
  if (!draft) setSermonWriting(false);
  renderStudyChoice();
  elements.studyStatus.textContent = draft
    ? `${message} ${draft.done === 1 ? 'A primeira parte está pronta' : `As ${draft.done} primeiras partes estão prontas`} aqui embaixo: toque em “Continuar a pregação” para seguir daí.`
    : message;
  if (draft) {
    renderSermonResult(draft, { writing: true });
    elements.cancelStudy.textContent = 'Voltar';
    elements.studyDialog.scrollTop = 0;
  }
}

/**
 * Exibe ou oculta o estado de carregamento dos controles do leitor.
 * @param {boolean} isLoading Estado atual da requisição.
 * @returns {void}
 */
function setReaderLoading(isLoading) {
  elements.studyChapter.disabled = isLoading || Boolean(state.globalSearch) || !state.currentVerses.length;
  elements.bookSelect.disabled = isLoading || state.books.length === 0;
  elements.chapterSelect.disabled = isLoading || !state.currentBookId;
  const chapters = state.chaptersByBook.get(state.currentBookId) || [];
  const position = chapters.findIndex((item) => Number(item.chapter) === state.currentChapter);
  elements.previous.disabled = isLoading || position <= 0;
  elements.next.disabled = isLoading || position < 0 || position >= chapters.length - 1;
  elements.previousBottom.disabled = elements.previous.disabled;
  elements.nextBottom.disabled = elements.next.disabled;
  elements.chapterTitle.setAttribute('aria-busy', String(isLoading));
}

/**
 * Retorna o nome legível de um livro, ou o identificador como último recurso.
 * @param {string} bookId Identificador do livro.
 * @returns {string} Nome do livro.
 */
function getBookName(bookId) {
  return state.books.find((book) => book.id === bookId)?.name || bookId;
}

/**
 * Cria uma chave estável para favorito e anotação de um versículo.
 * @param {string} bookId Identificador do livro.
 * @param {number} chapter Número do capítulo.
 * @param {number} verse Número do versículo.
 * @returns {string} Chave local do versículo.
 */
function makeVerseKey(bookId, chapter, verse) {
  return `${bookId}.${chapter}.${verse}`;
}

/**
 * Adiciona ou remove um versículo da lista de favoritos.
 * @param {{number: number, text: string}} verse Versículo ativo.
 * @param {string} bookName Nome do livro.
 * @returns {void}
 */
function toggleFavorite(verse, bookName, bookId = state.currentBookId, chapter = state.currentChapter) {
  const key = makeVerseKey(bookId, chapter, verse.number);
  const existingIndex = state.favorites.findIndex((item) => item.key === key);
  const nextFavorites = state.favorites.filter((item) => item.key !== key);
  if (existingIndex < 0) {
    nextFavorites.unshift({
      key,
      bookId,
      bookName,
      chapter,
      number: verse.number,
      text: verse.text,
      // Favoritado lendo outra versão: o texto guardado é dela (sem o campo, é a BPM).
      ...versionField(verse.version),
    });
  }
  if (persistValue(STORAGE_KEYS.favorites, nextFavorites)) {
    state.favorites = nextFavorites;
    if (state.currentVerses.length > 0 || state.globalSearch) {
      renderChapter();
    }
    renderFavorites();
    showStatus(existingIndex >= 0 ? 'Versículo removido dos favoritos.' : 'Versículo salvo nos favoritos.');
    if (existingIndex < 0) learnFromFavorite(bookId, chapter, verse.number, verse.text);
  }
}

/**
 * Favorita ou tira um trecho de um ou mais versículos (página "Hoje"). Cada versículo é guardado separado,
 * como no leitor; os que já eram favoritos continuam como estavam.
 * @param {{bookId: string, bookName: string, chapter: number, verses: Array<{number: number, text: string}>}} passage Trecho.
 * @returns {void}
 */
function toggleFavoritePassage(passage) {
  const nextFavorites = togglePassageFavorites(state.favorites, passage);
  if (!persistValue(STORAGE_KEYS.favorites, nextFavorites)) return;
  const added = nextFavorites.length > state.favorites.length;
  state.favorites = nextFavorites;
  if (state.currentVerses.length > 0 || state.globalSearch) renderChapter();
  renderFavorites();
  const [first, ...others] = passage.verses;
  const name = others.length ? 'Versículos' : 'Versículo';
  showStatus(added ? `${name} ${others.length ? 'salvos' : 'salvo'} nos favoritos.` : `${name} ${others.length ? 'removidos' : 'removido'} dos favoritos.`);
  if (added) learnFromFavorite(passage.bookId, passage.chapter, first.number, first.text);
}

/**
 * Renderiza favoritos e anotações na área pessoal.
 * @returns {void}
 */
function renderFavorites() {
  renderDailyFavorite();
  renderSavedTabs();
  elements.favoriteCount.textContent = String(state.favorites.length);
  elements.favoritesList.replaceChildren();
  if (state.favorites.length === 0) {
    elements.favoritesList.append(createEmptyState('Seus versículos favoritos aparecerão aqui. Toque no coração ao lado de um versículo durante a leitura.'));
    return;
  }

  for (const favorite of state.favorites) {
    const card = document.createElement('article');
    card.className = 'saved-card';
    const top = document.createElement('div');
    top.className = 'saved-card-top';

    const reference = document.createElement('button');
    reference.className = 'reference-link';
    reference.type = 'button';
    reference.textContent = `${favorite.bookName} ${favorite.chapter}:${favorite.number}`;
    reference.addEventListener('click', () => openVerse(favorite.bookId, favorite.chapter, favorite.number));

    const actions = document.createElement('div');
    actions.className = 'saved-actions';
    const noteButton = createTextButton(state.notes[favorite.key] ? 'Editar anotação' : 'Anotar', () => openNoteDialog(favorite, favorite.bookName));
    const shareButton = createTextButton('Compartilhar', () => {
      shareVerse(favorite);
    });
    const removeButton = createTextButton('Remover', () => removeFavorite(favorite.key));
    const studyButton = createTextButton('Estudar com IA', () => openStudy({
      bookId: favorite.bookId, bookName: favorite.bookName, chapter: favorite.chapter,
      verse: { number: favorite.number, text: favorite.text }, ...versionField(favorite.version),
    }));
    // Recurso avançado: some no modo simples (o CSS esconde a classe is-advanced).
    studyButton.className = 'text-button is-advanced';
    actions.append(noteButton, shareButton, studyButton, removeButton);
    top.append(reference);
    // Texto de outra versão: a sigla aparece ao lado da referência.
    if (favorite.version) top.append(createVersionChip(favorite.version));

    const verse = document.createElement('p');
    verse.className = 'saved-verse';
    // Versículo favorito que também está marcado aparece com a cor.
    renderVerseText(verse, favorite.text, state.highlights[favorite.key]?.color);
    card.append(top, verse, actions);
    if (state.notes[favorite.key]) {
      const note = document.createElement('p');
      note.className = 'saved-note';
      note.textContent = state.notes[favorite.key];
      card.append(note);
    }
    elements.favoritesList.append(card);
  }
}

/**
 * Abas da página "Favoritos": contagem de favoritos, de marcados e de estudos e qual está aberta.
 * @returns {void}
 */
function renderSavedTabs() {
  const showHighlights = state.savedTab === 'marcados';
  const showStudies = state.savedTab === 'estudos';
  elements.savedTabFavoritesCount.textContent = String(state.favorites.length);
  elements.savedTabHighlightsCount.textContent = String(Object.keys(state.highlights).length);
  elements.savedTabStudiesCount.textContent = String(state.studies.length);
  elements.savedTabFavorites.setAttribute('aria-pressed', String(!showHighlights && !showStudies));
  elements.savedTabHighlights.setAttribute('aria-pressed', String(showHighlights));
  elements.savedTabStudies.setAttribute('aria-pressed', String(showStudies));
  elements.favoritesPanel.hidden = showHighlights || showStudies;
  elements.highlightsPanel.hidden = !showHighlights;
  elements.studiesPanel.hidden = !showStudies;
}

/**
 * Troca a aba da página "Favoritos" (favoritos com coração, versículos marcados com cor ou estudos).
 * @param {'favoritos'|'marcados'|'estudos'} tab Aba.
 * @returns {void}
 */
function setSavedTab(tab) {
  closeHighlightPalette();
  state.savedTab = ['marcados', 'estudos'].includes(tab) ? tab : 'favoritos';
  state.removedStudy = null;
  state.highlightLimit = HIGHLIGHTS_PAGE_SIZE;
  renderSavedTabs();
  if (state.savedTab === 'marcados') {
    renderHighlights();
  } else if (state.savedTab === 'estudos') {
    renderStudies();
    refreshStudies();
  } else {
    renderFavorites();
  }
}

/**
 * Lista "Estudos": procura, cartões (o mais recente primeiro) e a linha "Desfazer" de um estudo apagado.
 * @returns {void}
 */
function renderStudies() {
  renderSavedTabs();
  const removed = state.removedStudy;
  const total = state.studies.length;
  const query = elements.studiesSearch.value.trim();
  elements.studiesSearchField.hidden = total === 0;
  elements.studiesNote.hidden = total === 0;
  const found = total ? searchStudies(state.studies, query) : [];
  elements.studiesSummary.textContent = total && query
    ? `${found.length} ${found.length === 1 ? 'estudo encontrado' : 'estudos encontrados'}.`
    : '';
  const rows = found.map(createStudyCard);
  // O estudo apagado deixa a linha "Desfazer" no lugar em que estava.
  if (removed) rows.splice(Math.min(removed.position, rows.length), 0, createRemovedStudyRow(removed.item));
  if (rows.length === 0) {
    rows.push(createEmptyState(total
      ? `Nenhum estudo com “${query}”. Tente outra palavra.`
      : 'Seus estudos aparecerão aqui. Durante a leitura, toque no ✦ de um versículo e peça a explicação: ela fica guardada sozinha neste aparelho.'));
  }
  elements.studiesList.replaceChildren(...rows);
}

/**
 * Cartão de um estudo: tocar nele abre o estudo; a lixeira apaga.
 * @param {object} item Estudo.
 * @returns {HTMLElement} Cartão.
 */
function createStudyCard(item) {
  const reference = studyReference(item);
  const card = document.createElement('article');
  card.className = 'saved-card study-card';
  card.dataset.study = item.id;
  const open = document.createElement('button');
  open.type = 'button';
  open.className = 'study-card-open';
  const title = document.createElement('span');
  title.className = 'study-card-title';
  title.textContent = reference;
  const text = document.createElement('span');
  text.className = 'study-card-text';
  text.textContent = item.text;
  const info = document.createElement('span');
  info.className = 'study-card-info';
  const date = studyDateLabel(item.createdAt);
  info.textContent = `${date.charAt(0).toUpperCase()}${date.slice(1)} · ${versionOf(item.version).sigla}`;
  open.append(title);
  if (item.sermon) {
    // Mini pregação: o culto e o título, para achar entre os estudos.
    card.classList.add('is-sermon');
    const kind = document.createElement('span');
    kind.className = 'study-card-kind';
    kind.textContent = `Mini pregação · ${sermonLabel(item.sermon)}`;
    open.append(kind);
    if (item.sermon.title) text.textContent = item.sermon.title;
  }
  open.append(text, info);
  open.addEventListener('click', () => openStudy(studyTarget(item)));
  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'study-card-remove';
  remove.setAttribute('aria-label', `Apagar ${item.sermon ? `a pregação de ${reference}, ${sermonLabel(item.sermon)}` : `o estudo de ${reference}`}`);
  // Desenho fixo da lixeira (nenhum texto da IA passa por aqui).
  const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  icon.setAttribute('viewBox', '0 0 18 18');
  icon.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', 'M3 5h12M7 5V3h4v2M4.5 5l.7 10h7.6l.7-10M7.5 8v4.5M10.5 8v4.5');
  icon.append(path);
  remove.append(icon);
  remove.addEventListener('click', () => removeStudy(item, card));
  card.append(open, remove);
  return card;
}

/**
 * Linha que fica no lugar de um estudo apagado, com "Desfazer".
 * @param {object} item Estudo apagado.
 * @returns {HTMLElement} Linha.
 */
function createRemovedStudyRow(item) {
  const row = document.createElement('div');
  row.className = 'study-removed';
  const text = document.createElement('p');
  text.textContent = item.sermon
    ? `Pregação de ${studyReference(item)} apagada.`
    : `Estudo de ${studyReference(item)} apagado.`;
  const undo = createTextButton('Desfazer', () => restoreStudy(item));
  undo.setAttribute('aria-label', `Desfazer: trazer de volta ${item.sermon ? 'a pregação' : 'o estudo'} de ${studyReference(item)}`);
  row.append(text, undo);
  return row;
}

/**
 * Apaga um estudo do aparelho e deixa o "Desfazer" no lugar até trocar de aba ou apagar outro.
 * @param {object} item Estudo.
 * @param {HTMLElement} card Cartão tocado (para saber a posição).
 * @returns {Promise<void>}
 */
async function removeStudy(item, card) {
  const position = [...elements.studiesList.querySelectorAll('.study-card')].indexOf(card);
  const studies = await deleteStudy(item.id);
  if (!studies) {
    showStatus('Não foi possível apagar o estudo. Tente de novo.', true);
    return;
  }
  state.removedStudy = { item, position: Math.max(0, position) };
  setStudies(studies);
  elements.studiesList.querySelector('.study-removed button')?.focus({ preventScroll: true });
  announce(item.sermon ? `Pregação de ${studyReference(item)} apagada.` : `Estudo de ${studyReference(item)} apagado.`);
}

/**
 * Traz de volta o estudo apagado.
 * @param {object} item Estudo.
 * @returns {Promise<void>}
 */
async function restoreStudy(item) {
  const studies = await saveStudy(item);
  if (!studies) {
    showStatus('Não foi possível trazer o estudo de volta. Tente de novo.', true);
    return;
  }
  state.removedStudy = null;
  setStudies(studies);
  // O foco volta para o cartão que reapareceu.
  [...elements.studiesList.querySelectorAll('.study-card')]
    .find((card) => card.dataset.study === item.id)
    ?.querySelector('.study-card-open')?.focus({ preventScroll: true });
  announce(`${item.sermon ? 'Pregação' : 'Estudo'} de ${studyReference(item)} de volta.`);
}

/**
 * Lista "Marcados": filtro por cor, ordem e cartões (versículos vizinhos da mesma cor viram um
 * trecho só). Mostra HIGHLIGHTS_PAGE_SIZE cartões por vez.
 * @returns {void}
 */
function renderHighlights() {
  renderSavedTabs();
  const counts = countByColor(state.highlights);
  const total = Object.keys(state.highlights).length;
  // Cor do filtro que ficou sem nenhum versículo (tirou a última marca dela): volta para "Todas".
  if (state.highlightFilter !== 'todas' && !counts[state.highlightFilter]) {
    state.highlightFilter = 'todas';
  }

  // Filtros: "Todas" e só as cores que têm versículos.
  const filters = [{ id: 'todas', label: 'Todas', count: total }]
    .concat(HIGHLIGHT_COLORS.filter((color) => counts[color.id] > 0)
      .map((color) => ({ id: color.id, label: color.label, count: counts[color.id] })));
  elements.highlightFilters.replaceChildren(...filters.map((filter) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'highlight-filter';
    chip.dataset.filter = filter.id;
    if (filter.id !== 'todas') {
      const dot = document.createElement('span');
      dot.className = 'highlight-dot';
      dot.dataset.mark = filter.id;
      dot.setAttribute('aria-hidden', 'true');
      chip.append(dot);
    }
    const label = document.createElement('span');
    label.textContent = filter.label;
    const count = document.createElement('span');
    count.className = 'highlight-filter-count';
    count.textContent = String(filter.count);
    chip.append(label, count);
    chip.setAttribute('aria-pressed', String(state.highlightFilter === filter.id));
    chip.setAttribute('aria-label', `${filter.label}: ${filter.count} ${filter.count === 1 ? 'versículo' : 'versículos'}`);
    return chip;
  }));
  elements.highlightTools.hidden = total === 0;
  elements.highlightSort.value = state.highlightSort;

  elements.highlightsList.replaceChildren();
  elements.highlightsMore.hidden = true;
  if (total === 0) {
    elements.highlightsSummary.textContent = '';
    elements.highlightsList.append(createEmptyState(state.simpleMode
      ? 'Seus versículos marcados aparecerão aqui. Durante a leitura, toque no versículo, depois em “Marcar”, e escolha uma cor.'
      : 'Seus versículos marcados aparecerão aqui. Durante a leitura, toque no marca-texto embaixo do versículo e escolha uma cor.'));
    return;
  }

  const groups = groupHighlights(state.highlights, {
    bookOrder: state.books.map((book) => book.id),
    color: state.highlightFilter,
    sort: state.highlightSort,
  });
  const verses = groups.reduce((sum, group) => sum + group.keys.length, 0);
  const colorName = state.highlightFilter === 'todas' ? '' : ` de ${highlightLabel(state.highlightFilter).toLowerCase()}`;
  elements.highlightsSummary.textContent = `${verses} ${verses === 1 ? 'versículo marcado' : 'versículos marcados'}${colorName}`
    + (groups.length < verses ? ` em ${groups.length} ${groups.length === 1 ? 'trecho' : 'trechos'}.` : '.');
  for (const group of groups.slice(0, state.highlightLimit)) {
    elements.highlightsList.append(createHighlightCard(group));
  }
  const remaining = groups.length - state.highlightLimit;
  elements.highlightsMore.hidden = remaining <= 0;
  elements.highlightsMore.textContent = remaining > 0 ? `Mostrar mais (${remaining})` : '';
}

/**
 * Cartão de um trecho marcado: referência (abre no leitor), texto com a cor e as ações
 * "Trocar cor", "Compartilhar" e "Tirar a marca".
 * @param {ReturnType<typeof groupHighlights>[number]} group Trecho.
 * @returns {HTMLElement} Cartão.
 */
function createHighlightCard(group) {
  const label = highlightReference(group);
  const verses = group.verses.map((verse) => ({
    key: makeVerseKey(group.bookId, group.chapter, verse.number),
    bookId: group.bookId,
    bookName: group.bookName,
    chapter: group.chapter,
    number: verse.number,
    text: verse.text,
    ...versionField(group.version),
  }));
  const card = document.createElement('article');
  card.className = 'saved-card highlight-card';
  card.dataset.mark = group.color;
  // Chaves do trecho (separadas por espaço), para achar o cartão depois de trocar a cor.
  card.dataset.groupKeys = group.keys.join(' ');

  const top = document.createElement('div');
  top.className = 'saved-card-top';
  const reference = document.createElement('button');
  reference.className = 'reference-link';
  reference.type = 'button';
  reference.textContent = label;
  reference.addEventListener('click', () => openVerse(group.bookId, group.chapter, group.number));
  const tag = document.createElement('span');
  tag.className = 'highlight-tag';
  const dot = document.createElement('span');
  dot.className = 'highlight-dot';
  dot.dataset.mark = group.color;
  dot.setAttribute('aria-hidden', 'true');
  tag.append(dot, highlightLabel(group.color));
  top.append(reference, tag);
  // Texto de outra versão: a sigla aparece ao lado da referência.
  if (group.version !== DEFAULT_VERSION) top.append(createVersionChip(group.version));

  const text = document.createElement('p');
  text.className = 'saved-verse';
  if (group.verses.length === 1) {
    renderVerseText(text, group.verses[0].text, group.color);
  } else {
    // Trecho: cada versículo com o número pequeno na frente, todos com a cor.
    const mark = document.createElement('mark');
    mark.className = 'verse-mark';
    mark.dataset.mark = group.color;
    group.verses.forEach((verse, index) => {
      const number = document.createElement('sup');
      number.className = 'highlight-verse-number';
      number.textContent = String(verse.number);
      mark.append(...(index > 0 ? [' '] : []), number, verse.text);
    });
    text.append(mark);
  }

  const actions = document.createElement('div');
  actions.className = 'saved-actions';
  const change = createTextButton('Trocar cor', () => toggleHighlightPalette(change, { label, verses }));
  change.className = 'text-button highlight-change';
  change.setAttribute('aria-haspopup', 'true');
  change.setAttribute('aria-expanded', 'false');
  change.setAttribute('aria-label', `Trocar a cor de ${label}`);
  const share = createTextButton('Compartilhar', () => shareVerse({
    bookId: group.bookId,
    bookName: group.bookName,
    chapter: group.chapter,
    number: group.number,
    ...(group.endNumber > group.number ? { endNumber: group.endNumber } : {}),
    text: group.text,
    verses: group.verses,
    ...versionField(group.version),
  }));
  share.setAttribute('aria-label', `Compartilhar ${label}`);
  const remove = createTextButton('Tirar a marca', () => chooseHighlight({ label, verses }, null));
  remove.setAttribute('aria-label', `Tirar a marca de ${label}`);
  actions.append(change, share, remove);
  card.append(top, text, actions);
  return card;
}

/**
 * Remove um favorito e atualiza a persistência e a interface.
 * @param {string} key Chave do versículo.
 * @returns {void}
 */
function removeFavorite(key) {
  const nextFavorites = state.favorites.filter((item) => item.key !== key);
  if (persistValue(STORAGE_KEYS.favorites, nextFavorites)) {
    state.favorites = nextFavorites;
    renderFavorites();
    renderChapter();
    showStatus('Versículo removido dos favoritos.');
  }
}

/* ===================== Marca-texto (cores nos versículos) ===================== */

/**
 * Abre a paleta de cores do botão, ou fecha se ela já estiver aberta para ele.
 * @param {HTMLElement} button Botão que abriu a paleta.
 * @param {{label: string, verses: Array<{key: string, bookId: string, bookName: string, chapter: number, number: number, text: string}>}} target
 *   Versículo (ou trecho, na lista "Marcados") que recebe a cor.
 * @returns {void}
 */
function toggleHighlightPalette(button, target) {
  if (state.highlightPalette?.button === button) {
    closeHighlightPalette({ focus: true });
    return;
  }
  openHighlightPalette(button, target);
}

/**
 * Mostra a paleta logo abaixo dos botões do versículo (no leitor, na barra da conversa ou no cartão
 * da lista): cinco cores e, se já houver marca, "Tirar a cor". Uma paleta aberta por vez.
 * @param {HTMLElement} button Botão que abriu a paleta.
 * @param {{label: string, verses: Array<object>}} target Versículo(s) que recebem a cor.
 * @returns {void}
 */
function openHighlightPalette(button, target) {
  closeHighlightPalette();
  const current = highlightColorOf(target);
  const palette = document.createElement('div');
  palette.className = 'highlight-palette';
  palette.id = `paleta-${target.verses[0].key.replaceAll('.', '-')}`;
  palette.setAttribute('role', 'group');
  palette.setAttribute('aria-label', `Cor do marca-texto para ${target.label}`);
  for (const color of HIGHLIGHT_COLORS) {
    const swatch = document.createElement('button');
    swatch.type = 'button';
    swatch.className = 'highlight-swatch';
    swatch.dataset.mark = color.id;
    swatch.title = color.label;
    swatch.setAttribute('aria-label', color.label);
    // Cor atual "apertada": tocar nela de novo tira a marca (como um interruptor).
    swatch.setAttribute('aria-pressed', String(color.id === current));
    swatch.addEventListener('click', () => chooseHighlight(target, color.id === current ? null : color.id));
    palette.append(swatch);
  }
  if (current) {
    const clear = document.createElement('button');
    clear.type = 'button';
    clear.className = 'highlight-clear';
    clear.textContent = 'Tirar a cor';
    clear.addEventListener('click', () => chooseHighlight(target, null));
    palette.append(clear);
  }
  // Setas movem entre as cores; Esc fecha e devolve o foco ao botão.
  palette.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      closeHighlightPalette({ focus: true });
      return;
    }
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    const items = [...palette.querySelectorAll('button')];
    const index = items.indexOf(document.activeElement);
    if (index < 0) return;
    event.preventDefault();
    const step = event.key === 'ArrowRight' ? 1 : -1;
    items[(index + step + items.length) % items.length].focus();
  });
  // Saiu da paleta com Tab para outro lugar: fecha (sem roubar o foco de onde a pessoa foi).
  palette.addEventListener('focusout', (event) => {
    if (event.relatedTarget && !palette.contains(event.relatedTarget) && event.relatedTarget !== button) {
      closeHighlightPalette();
    }
  });
  // Na barra da conversa a paleta vai no fim (depois do ×, numa linha só dela); nos outros lugares,
  // logo depois da fila de botões.
  const chatBar = button.closest('.chat-actions');
  if (chatBar) {
    chatBar.append(palette);
  } else {
    (button.closest('.verse-actions, .saved-actions') ?? button).after(palette);
  }
  button.setAttribute('aria-expanded', 'true');
  button.setAttribute('aria-controls', palette.id);
  state.highlightPalette = { button, palette };
  // Foco na cor atual (ou na primeira): o teclado escolhe direto; no toque não muda nada.
  (palette.querySelector('[aria-pressed="true"]') ?? palette.querySelector('.highlight-swatch'))?.focus({ preventScroll: true });
}

/**
 * Fecha a paleta aberta (se houver).
 * @param {{focus?: boolean}} [options] focus: devolve o foco ao botão que abriu a paleta.
 * @returns {void}
 */
function closeHighlightPalette({ focus = false } = {}) {
  const open = state.highlightPalette;
  if (!open) return;
  state.highlightPalette = null;
  open.palette.remove();
  open.button.setAttribute('aria-expanded', 'false');
  open.button.removeAttribute('aria-controls');
  if (focus && open.button.isConnected) {
    open.button.focus({ preventScroll: true });
  }
}

/**
 * Cor de um versículo ou trecho (a do primeiro versículo; num trecho da lista todos têm a mesma).
 * @param {{verses: Array<{key: string}>}} target Versículo(s).
 * @returns {string|null} Id da cor, ou null sem marca.
 */
function highlightColorOf(target) {
  return state.highlights[target.verses[0].key]?.color ?? null;
}

/**
 * Marca, troca a cor ou tira a marca do versículo (ou do trecho inteiro, na lista "Marcados"),
 * guarda junto com favoritos e anotações e repinta tudo no lugar.
 * @param {{label: string, verses: Array<object>}} target Versículo(s).
 * @param {string|null} color Id da cor, ou null para tirar a marca.
 * @returns {void}
 */
function chooseHighlight(target, color) {
  const fromList = state.highlightPalette?.button.classList.contains('highlight-change');
  closeHighlightPalette({ focus: true });
  if (color === highlightColorOf(target) && target.verses.every((verse) => (state.highlights[verse.key]?.color ?? null) === color)) {
    return;
  }
  let next = state.highlights;
  const at = new Date().toISOString();
  for (const verse of target.verses) {
    next = color ? setHighlight(next, makeHighlight(verse, color, at)) : removeHighlight(next, verse.key);
  }
  if (!persistValue(STORAGE_KEYS.highlights, next)) {
    return;
  }
  state.highlights = next;
  paintHighlights(target.verses.map((verse) => verse.key));
  // Leitores de tela ouvem o que mudou; na tela, a própria cor já mostra.
  announce(color
    ? `${target.label} marcado de ${highlightLabel(color).toLowerCase()}.`
    : `Marca tirada de ${target.label}.`);
  if (fromList) {
    // A lista foi redesenhada: o foco vai para o cartão do mesmo trecho (ou para o título da lista).
    const card = elements.highlightsList.querySelector(`[data-group-keys~="${target.verses[0].key}"] .highlight-change`);
    (card ?? elements.highlightsSummary).focus({ preventScroll: true });
  }
}

/**
 * Repinta, sem redesenhar o capítulo, todos os lugares que mostram estes versículos:
 * linhas do leitor e das buscas, balões da conversa, botões do marca-texto e a página de favoritos.
 * @param {string[]} keys Chaves dos versículos que mudaram.
 * @returns {void}
 */
function paintHighlights(keys) {
  for (const key of keys) {
    const color = state.highlights[key]?.color ?? null;
    for (const row of document.querySelectorAll(`.verse-row[data-verse-key="${key}"]`)) {
      const text = row.querySelector('.verse-text');
      if (text) renderVerseText(text, text.textContent, color);
    }
    for (const button of document.querySelectorAll(`.verse-mark-action[data-mark-for="${key}"]`)) {
      paintHighlightButton(button);
    }
    // Modo conversa: os pedaços do versículo ficam nos balões do capítulo aberto.
    const [bookId, chapter, number] = key.split('.');
    if (bookId === state.currentBookId && Number(chapter) === state.currentChapter) {
      for (const piece of elements.verseList.querySelectorAll(`.chat-piece[data-verse="${number}"]`)) {
        if (color) piece.dataset.mark = color;
        else delete piece.dataset.mark;
      }
    }
  }
  if (state.activeView === 'favorites') {
    renderFavorites();
    renderHighlights();
  } else {
    renderSavedTabs();
  }
}

/**
 * Aviso só para leitores de tela (região "polite" escondida da tela): marca-texto e modo simples,
 * que já mostram a mudança na própria tela e não precisam do aviso amarelo do topo.
 * @param {string} message Texto do aviso.
 * @returns {void}
 */
function announce(message) {
  // Limpa antes, para o mesmo aviso repetido ser lido de novo.
  elements.liveAnnouncer.textContent = '';
  window.setTimeout(() => {
    elements.liveAnnouncer.textContent = message;
  }, 50);
}

/* ===================== Modo simples: ações que aparecem ao tocar no versículo ===================== */

/**
 * Abre ou fecha as ações de um versículo no modo simples (uma linha aberta por vez).
 * @param {HTMLElement} row Linha do versículo.
 * @param {string} key Chave do versículo.
 * @param {boolean} open true para abrir.
 * @returns {void}
 */
function setVerseActionsOpen(row, key, open) {
  closeHighlightPalette();
  for (const other of document.querySelectorAll('.verse-row.is-open')) {
    if (other !== row) {
      other.classList.remove('is-open');
      other.querySelector('.verse-number')?.setAttribute('aria-expanded', 'false');
    }
  }
  row.classList.toggle('is-open', open);
  row.querySelector('.verse-number')?.setAttribute('aria-expanded', String(open));
  state.openVerseKey = open ? key : null;
}

/**
 * Cria um botão textual reutilizável para ações nas listas salvas.
 * @param {string} label Texto e rótulo acessível do botão.
 * @param {() => void} action Ação disparada ao clicar.
 * @returns {HTMLButtonElement} Botão configurado.
 */
function createTextButton(label, action) {
  const button = document.createElement('button');
  button.className = 'text-button';
  button.type = 'button';
  button.textContent = label;
  button.addEventListener('click', action);
  return button;
}

/* ===================== Compartilhar versículos (regras em src/share-verses.mjs) ===================== */

/** Quanto a janela espera o capítulo antes de abrir sem a fila de números (que entra quando ele chegar), em ms. */
const SHARE_CHAPTER_WAIT = 150;
/** Espera depois de um toque num número para refazer a imagem: vários toques seguidos fazem uma imagem só. */
const SHARE_CARD_DELAY = 120;
/** Quanto a imagem pode demorar antes de a janela dizer que está preparando, em milissegundos. */
const SHARE_CARD_SLOW = 700;

/**
 * Abre a janela de compartilhar com o versículo (ou trecho) e a fila de números do capítulo, para juntar outros.
 * @param {import('./share-verses.mjs').SharedVerse} verse Dados completos do versículo. `bookId` acha o capítulo;
 *   `verses` traz os versículos de um trecho separados.
 * @returns {Promise<void>}
 */
async function shareVerse(verse) {
  const share = { verse, options: [], chosen: chosenNumbers(verse), passage: null, withImage: true, asImage: false, photo: null };
  state.share = share;
  const chapter = readShareChapter(verse).catch((error) => {
    // Sem o capítulo (primeira visita sem internet, por exemplo), o versículo sai como sempre, só sem a fila.
    console.warn('[share] O capítulo não abriu; dá para compartilhar só o versículo.', error);
    return [];
  });
  const waited = await Promise.race([chapter, new Promise((resolve) => { setTimeout(resolve, SHARE_CHAPTER_WAIT); })]);
  // Outro versículo foi aberto para compartilhar enquanto o capítulo chegava.
  if (state.share !== share) return;

  resetSharePhoto();
  clearShareImage();
  setShareChapter(share, waited ?? null);
  renderShare();
  showShareMessage(shareTip());
  if (!elements.shareDialog.open) elements.shareDialog.showModal();
  // O navegador escolheria o miolo, que rola; o foco começa num botão, como nas outras janelas.
  elements.closeShare.focus({ preventScroll: true });
  // Na tela deitada quem rola é a janela inteira.
  elements.shareBody.scrollTop = 0;
  elements.shareDialog.scrollTop = 0;
  scrollToShareNumber(share.chosen[0]);
  fitShareText();
  prepareShareCard();
  if (waited) return;

  const late = await chapter;
  if (state.share !== share) return;
  const text = elements.shareText.value;
  setShareChapter(share, late);
  renderShare();
  scrollToShareNumber(share.chosen[0]);
  // Trecho que veio num texto só: com o capítulo, ganha os números.
  if (elements.shareText.value !== text) prepareShareCard();
}

/**
 * Capítulo do versículo que vai ser compartilhado. Com a economia de dados do celular ligada, não baixa o arquivo de
 * uma versão só para mostrar os números (um favorito feito em outra versão, por exemplo).
 * @param {import('./share-verses.mjs').SharedVerse} verse Versículo.
 * @returns {Promise<Array<{number: number, text: string}>>} Versículos do capítulo.
 */
async function readShareChapter(verse) {
  const version = verse.version ?? DEFAULT_VERSION;
  if (version !== DEFAULT_VERSION && version !== state.version
      && navigator.connection?.saveData && !(await isVersionSaved(version))) {
    return [];
  }
  return readChapterVerses(verse);
}

/**
 * Monta a fila de números com os versículos do capítulo.
 * @param {object} share Janela aberta (state.share).
 * @param {Array<{number: number, text: string}>|null} chapterVerses Versículos; null enquanto o capítulo não chega.
 * @returns {void}
 */
function setShareChapter(share, chapterVerses) {
  const { verse } = share;
  share.options = shareOptions(verse, chapterVerses ?? []);
  elements.shareVersesLabel.textContent = `Juntar mais versículos de ${verse.bookName} ${verse.chapter}`;
  // Capítulo de um versículo só, ou que não abriu: não há o que juntar.
  elements.shareVerses.hidden = Boolean(chapterVerses) && share.options.length < 2;
  elements.shareVerses.setAttribute('aria-busy', String(!chapterVerses));
  elements.shareNumbers.replaceChildren(...(chapterVerses ? share.options : []).map(({ number, text }) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'share-number';
    button.dataset.number = String(number);
    button.textContent = String(number);
    button.setAttribute('aria-label', `Versículo ${number}`);
    // Começo do versículo, para quem para o mouse em cima; o leitor de tela lê como descrição.
    button.title = text.length > 70 ? `${text.slice(0, 70).trimEnd()}…` : text;
    button.tabIndex = number === share.chosen[0] ? 0 : -1;
    return button;
  }));
}

/**
 * Mostra na janela o trecho escolhido: referência, números, texto e se ele sai como imagem ou como texto.
 * @returns {void}
 */
function renderShare() {
  const { share } = state;
  const { verse, options, chosen } = share;
  const passage = sharePassage(verse, options, chosen);
  const kind = shareKind(passage);
  share.passage = passage;
  share.withImage = kind === 'image' || (kind === 'long' && share.asImage);

  const reference = `${verse.bookName} ${verse.chapter}:${formatVerseNumbers(passage)}`;
  elements.shareTitle.textContent = reference;
  elements.sharePreview.alt = `Prévia do cartão com ${reference}`;
  let text = '';
  try {
    text = formatVerseForSharing(passage);
  } catch (error) {
    console.error('[share] Versículo incompleto.', error);
  }
  elements.shareText.value = text;

  for (const button of elements.shareNumbers.children) {
    button.setAttribute('aria-pressed', String(chosen.includes(Number(button.dataset.number))));
  }
  const skipped = skippedNumbers(chosen, options);
  elements.shareComplete.hidden = skipped.length === 0;
  elements.shareComplete.textContent = `Completar do ${chosen[0]} ao ${chosen.at(-1)}`;
  elements.shareHint.textContent = elements.shareNumbers.childElementCount ? shareHint(chosen.length) : 'Abrindo os versículos do capítulo…';
  // Com o botão na tela, a frase fica só para o leitor de tela.
  elements.shareHint.classList.toggle('sr-only', skipped.length > 0);

  elements.sharePreviewBox.hidden = !share.withImage;
  elements.sharePhotoPicker.hidden = !share.withImage;
  elements.shareLong.hidden = share.withImage;
  elements.shareAsImage.hidden = kind !== 'long';
  elements.shareImageButton.hidden = !share.withImage || !canShareImages();
  elements.downloadShareImage.hidden = !share.withImage;
  elements.shareTextButton.hidden = typeof navigator.share !== 'function';
  markMainShareButton();
  fitShareText();
}

/** Deixa um botão só em destaque: o primeiro da lista que está na tela, que manda o que a pessoa está vendo. */
function markMainShareButton() {
  const buttons = [elements.shareImageButton, elements.downloadShareImage, elements.shareTextButton, elements.copyShareText];
  const main = buttons.find((button) => !button.hidden);
  for (const button of buttons) {
    button.classList.toggle('primary-button', button === main);
    button.classList.toggle('secondary-button', button !== main);
  }
}

/** Deixa a caixa de texto do tamanho do trecho; o trecho comprido rola dentro dela. */
function fitShareText() {
  const { share } = state;
  if (!share || !elements.shareDialog.open) return;
  const limit = share.withImage ? 460 : 292;
  // Mesmo texto (trocou só a foto, por exemplo): não mede de novo, para a janela não andar.
  const fitted = `${limit} ${elements.shareText.value}`;
  if (share.fitted === fitted) return;
  share.fitted = fitted;
  const { style } = elements.shareText;
  style.height = 'auto';
  style.height = `${Math.min(limit, elements.shareText.scrollHeight + 2)}px`;
}

/**
 * Leva a fila até um número, com o anterior aparecendo pela metade (mostra que dá para voltar também).
 * @param {number} number Número.
 * @returns {void}
 */
function scrollToShareNumber(number) {
  const button = elements.shareNumbers.querySelector(`[data-number="${number}"]`);
  if (button) elements.shareNumbers.scrollLeft = button.offsetLeft - 40;
}

/**
 * Põe o foco num número da fila. Só ele entra na ordem do Tab: as setas andam entre os outros.
 * @param {HTMLButtonElement|null|undefined} button Número.
 * @returns {void}
 */
function focusShareNumber(button) {
  if (!button) return;
  for (const item of elements.shareNumbers.children) item.tabIndex = item === button ? 0 : -1;
  button.focus({ preventScroll: true });
  button.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

/**
 * Troca os versículos escolhidos e refaz o que sai.
 * @param {number[]} chosen Números, em ordem.
 * @returns {void}
 */
function chooseShareVerses(chosen) {
  if (!state.share || chosen === state.share.chosen) return;
  state.share.chosen = chosen;
  renderShare();
  showShareMessage(shareTip());
  prepareShareCard({ delay: SHARE_CARD_DELAY });
}

/**
 * Aviso curto acima dos botões da janela (vazio para tirar).
 * @param {string} message Aviso.
 * @returns {void}
 */
function showShareMessage(message) {
  elements.shareInstructions.textContent = message;
}

/** Dica que fica na barra onde o aparelho não manda imagem pelo menu de compartilhar (vazia nos outros). */
function shareTip() {
  return state.share?.withImage && elements.shareImageButton.hidden
    ? 'Baixe a imagem para anexar na mensagem, ou copie o texto.'
    : '';
}

/** Tira a foto escolhida da janela. */
function resetSharePhoto() {
  if (state.share) state.share.photo = null;
  elements.sharePhoto.value = '';
  elements.sharePhotoName.textContent = 'Nenhuma foto';
  elements.removeSharePhoto.hidden = true;
}

/** Tira da janela a imagem pronta e libera a memória dela. */
function clearShareImage() {
  state.shareFile = null;
  if (state.shareImageUrl) URL.revokeObjectURL(state.shareImageUrl);
  state.shareImageUrl = null;
  elements.sharePreview.removeAttribute('src');
  elements.sharePreview.hidden = true;
}

/**
 * Faz a imagem do trecho escolhido. A anterior continua na tela até a nova ficar pronta, mas não pode mais ser
 * enviada: o que sai é sempre o que está escolhido.
 * @param {{delay?: number}} [options] delay: espera antes de começar (vários toques seguidos fazem uma imagem só).
 * @returns {Promise<void>}
 */
async function prepareShareCard({ delay = 0 } = {}) {
  const { share } = state;
  const requestVersion = ++state.shareRequestVersion;
  const isCurrent = () => state.share === share && requestVersion === state.shareRequestVersion;
  state.shareFile = null;
  elements.shareImageButton.disabled = true;
  elements.downloadShareImage.disabled = true;
  if (!share.withImage) {
    clearShareImage();
    return;
  }

  if (delay) {
    await new Promise((resolve) => { setTimeout(resolve, delay); });
    if (!isCurrent()) return;
  }
  const slow = setTimeout(() => { if (isCurrent()) showShareMessage('Preparando a imagem…'); }, SHARE_CARD_SLOW);
  try {
    const { blob, file } = await createVerseShareCard(share.passage, { photoFile: share.photo });
    if (!isCurrent()) return;
    const url = URL.createObjectURL(blob);
    await decodeImage(url);
    if (!isCurrent()) {
      URL.revokeObjectURL(url);
      return;
    }
    const oldUrl = state.shareImageUrl;
    state.shareFile = file;
    state.shareImageUrl = url;
    elements.sharePreview.src = url;
    elements.sharePreview.hidden = false;
    if (oldUrl) URL.revokeObjectURL(oldUrl);
    elements.shareImageButton.hidden = !canShareImage(file);
    elements.shareImageButton.disabled = false;
    elements.downloadShareImage.disabled = false;
    markMainShareButton();
    showShareMessage(shareTip());
  } catch (error) {
    if (!isCurrent()) return;
    console.error('[share] Não foi possível preparar o cartão do versículo.', error);
    clearShareImage();
    elements.sharePreviewBox.hidden = true;
    elements.shareImageButton.hidden = true;
    elements.downloadShareImage.hidden = true;
    markMainShareButton();
    showShareMessage(share.photo
      ? `Não foi possível incluir a foto: ${error.message} Remova-a para gerar o cartão sem foto; o texto continua disponível.`
      : 'Não foi possível gerar a imagem. Você ainda pode compartilhar ou copiar o texto.');
  } finally {
    clearTimeout(slow);
  }
}

/**
 * Espera a imagem estar pronta para desenhar, para a troca na tela não piscar.
 * @param {string} url Endereço da imagem.
 * @returns {Promise<void>}
 */
async function decodeImage(url) {
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
  } catch {
    // Navegador sem decode(): a imagem aparece do mesmo jeito, só pode piscar.
  }
}

/**
 * O aparelho aceita mandar imagens pelo menu de compartilhar? Pergunta com um arquivo de teste, para o botão já
 * nascer no lugar certo, antes de o cartão ficar pronto.
 * @returns {boolean} true se aceita.
 */
function canShareImages() {
  return typeof File === 'function' && canShareImage(new File([new Uint8Array(1)], 'cartao.png', { type: 'image/png' }));
}

/**
 * Verifica se o navegador pode anexar o PNG no compartilhamento nativo.
 * @param {File} file Imagem pronta para envio.
 * @returns {boolean} Indica se o compartilhamento de arquivos está disponível.
 */
function canShareImage(file) {
  if (typeof navigator.share !== 'function' || typeof navigator.canShare !== 'function') {
    return false;
  }
  try {
    return navigator.canShare({ files: [file] });
  } catch (error) {
    console.warn('[share] O navegador não aceitou a imagem como anexo.', error);
    return false;
  }
}

/**
 * Envia somente o cartão PNG, que já contém o versículo, pelo menu nativo do dispositivo.
 * @returns {Promise<void>}
 */
async function sharePreparedImage() {
  if (!state.shareFile) {
    return;
  }
  try {
    const image = state.shareFile;
    const result = await shareVerseContent(elements.shareText.value, image, {
      shareImage: canShareImage(image)
        ? (file) => navigator.share({ files: [file] })
        : undefined,
    });
    if (result === 'image-shared') {
      elements.shareDialog.close();
      showStatus('Cartão do versículo enviado ao menu de compartilhamento.');
      return;
    }
    downloadPreparedImage();
    showShareMessage('O navegador não aceita anexar imagens ao compartilhamento; o PNG foi baixado para você anexá-lo.');
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      return;
    }
    console.error('[share] Não foi possível enviar o cartão do versículo.', error);
    showShareMessage('Não foi possível abrir o compartilhamento. Baixe o PNG e anexe-o à sua mensagem.');
  }
}

/**
 * Compartilha somente o texto como alternativa para aplicativos que não aceitam anexos.
 * @returns {Promise<void>}
 */
async function sharePreparedText() {
  try {
    const result = await shareVerseText(elements.shareText.value, {
      share: typeof navigator.share === 'function'
        ? (text) => navigator.share({ text })
        : undefined,
    });
    if (result === 'shared') {
      const many = state.share?.chosen.length > 1;
      elements.shareDialog.close();
      showStatus(`${many ? 'Versículos enviados' : 'Versículo enviado'} ao menu de compartilhamento.`);
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      return;
    }
    console.error('[share] Não foi possível compartilhar o texto.', error);
    showShareMessage('Não foi possível abrir o compartilhamento. Use “Copiar texto” e cole na sua mensagem.');
  }
}

/**
 * Baixa o cartão PNG para anexá-lo manualmente em aplicativos sem suporte a imagens compartilhadas.
 * @returns {void}
 */
function downloadPreparedImage() {
  if (!state.shareFile) {
    return;
  }
  downloadFile(state.shareFile);
  showShareMessage('Cartão PNG baixado. Anexe a imagem à sua mensagem.');
}

/**
 * Baixa um arquivo criado pelo app.
 * @param {File} file Arquivo.
 * @returns {void}
 */
function downloadFile(file) {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  link.hidden = true;
  document.body.append(link);
  link.click();
  window.setTimeout(() => {
    link.remove();
    URL.revokeObjectURL(url);
  }, 1000);
}

/**
 * Abre a anotação de um versículo, preenchendo o texto já salvo se existir.
 * @param {{number: number, text: string, key?: string, bookId?: string, chapter?: number}} verse Versículo alvo.
 * @param {string} bookName Nome do livro.
 * @returns {void}
 */
function openNoteDialog(verse, bookName, bookId = verse.bookId || state.currentBookId, chapter = verse.chapter || state.currentChapter) {
  const key = verse.key || makeVerseKey(bookId, chapter, verse.number);
  state.noteTarget = { key, verse: verse.number, bookId, chapter };
  elements.noteTitle.textContent = state.notes[key] ? 'Sua anotação' : 'Guardar uma reflexão';
  elements.noteReference.textContent = `${bookName} ${chapter}:${verse.number}`;
  elements.noteVerse.textContent = verse.text;
  elements.noteText.value = state.notes[key] || '';
  elements.deleteNote.hidden = !state.notes[key];
  elements.noteDialog.showModal();
  elements.noteText.focus();
}

/**
 * Salva uma anotação ou remove a existente sem enviar conteúdo para a API.
 * @param {string} value Texto da anotação.
 * @returns {void}
 */
function saveNote(value) {
  if (!state.noteTarget) {
    return;
  }
  const text = value.trim();
  if (storeNote(state.noteTarget.key, text)) {
    elements.noteDialog.close();
    showStatus(text ? 'Anotação salva neste navegador.' : 'Anotação removida.');
  }
}

/**
 * Guarda (ou apaga, com texto vazio) a anotação de um versículo e atualiza o leitor e os favoritos.
 * @param {string} key Versículo ("PHP.4.13").
 * @param {string} text Anotação, sem espaços sobrando nas pontas.
 * @returns {boolean} true se o navegador guardou.
 */
function storeNote(key, text) {
  const nextNotes = { ...state.notes };
  if (text) nextNotes[key] = text;
  else delete nextNotes[key];
  if (!persistValue(STORAGE_KEYS.notes, nextNotes)) return false;
  state.notes = nextNotes;
  renderFavorites();
  // Antes do primeiro capítulo carregar (momento feito logo ao abrir), não há o que redesenhar.
  if (state.currentVerses.length > 0 || state.globalSearch) renderChapter();
  return true;
}

/**
 * Abre o capítulo associado a um versículo e destaca a linha correspondente.
 * @param {string} bookId Identificador do livro.
 * @param {number} chapter Capítulo do versículo.
 * @param {number} verse Número do versículo.
 * @returns {Promise<void>}
 */
async function openVerse(bookId, chapter, verse) {
  activateView('reader');
  await loadChapter(bookId, chapter, { focusVerse: verse });
}

/* ---------- Passagens ligadas (referências cruzadas) ---------- */

/**
 * Diz se o versículo tem passagens ligadas, pelas ligações do livro já carregadas.
 * @param {string} bookId Livro.
 * @param {number} chapter Capítulo.
 * @param {number} number Versículo.
 * @returns {boolean} true quando há ao menos uma ligação (false enquanto o livro não carregou).
 */
function hasCrossRefs(bookId, chapter, number) {
  return state.crossRefBooks.get(bookId)?.has(`${chapter}:${number}`) ?? false;
}

/**
 * Botão de elo de um versículo do leitor. Ocupa o lugar desde o começo (sem pular a linha), mas só
 * aparece quando as ligações do livro chegam e o versículo tem alguma (classe is-ready).
 * @param {string} bookId Livro.
 * @param {string} bookName Nome do livro na tela.
 * @param {number} chapter Capítulo.
 * @param {{number: number, text: string}} verse Versículo.
 * @returns {HTMLButtonElement} Botão.
 */
function createCrossRefButton(bookId, bookName, chapter, verse) {
  const button = document.createElement('button');
  button.className = 'verse-action verse-link-action';
  button.type = 'button';
  button.dataset.crossRef = `${bookId}.${chapter}.${verse.number}`;
  button.setAttribute('aria-label', `Passagens ligadas a ${bookName} ${chapter}:${verse.number}`);
  button.setAttribute('aria-haspopup', 'dialog');
  const icon = document.createElement('span');
  icon.className = 'verse-link-icon';
  icon.setAttribute('aria-hidden', 'true');
  button.append(icon);
  button.classList.toggle('is-ready', hasCrossRefs(bookId, chapter, verse.number));
  button.addEventListener('click', () => {
    // Quem já tocou no elo não precisa mais da dica.
    document.querySelector('.cross-ref-hint')?.remove();
    button.classList.remove('is-hinted');
    openCrossRefs({
      bookId, bookName, chapter, verse: { number: verse.number, text: verse.text }, ...versionField(verse.version),
    });
  });
  return button;
}

/**
 * Destaca no leitor o trecho aberto por uma ligação e põe a etiqueta "Ligado a ..." no primeiro versículo.
 * @param {HTMLElement} row Linha do versículo.
 * @param {HTMLElement} text Parágrafo do texto (recebe a etiqueta).
 * @param {string} bookId Livro.
 * @param {number} chapter Capítulo.
 * @param {number} number Versículo.
 * @returns {void}
 */
function markCrossRefTarget(row, text, bookId, chapter, number) {
  const trail = state.crossRefTrail;
  const item = trail?.items[trail.index];
  if (!item || !crossRefIncludes(item.ref, bookId, chapter, number)) return;
  row.classList.add('is-linked');
  if (item.ref.chapter === chapter && item.ref.verse === number) {
    row.classList.add('is-linked-start');
    text.dataset.linkTag = `Ligado a ${trail.originLabel}`;
  }
}

/**
 * Depois de desenhar o capítulo: carrega as ligações do livro, se ainda não vieram, ou mostra a dica.
 * @returns {void}
 */
function syncCrossRefs() {
  // Modo simples: sem elos na tela, nem precisa baixar as ligações do livro.
  if (state.simpleMode) return;
  if (state.crossRefBooks.has(state.currentBookId)) {
    showCrossRefHint();
  } else {
    ensureCrossRefs(state.currentBookId);
  }
}

/**
 * Busca as ligações de um livro (uma vez) e mostra os botões de elo dos versículos que têm alguma.
 * Só busca com a Bíblia do aparelho pronta: é dela que vem o texto das passagens no painel.
 * @param {string} bookId Livro.
 * @returns {void}
 */
function ensureCrossRefs(bookId) {
  if (!bookId || state.crossRefBooks.has(bookId) || !state.localCorpusReady) return;
  crossRefStore.forBook(bookId).then((links) => {
    state.crossRefBooks.set(bookId, links);
    revealCrossRefButtons(bookId);
  }, (error) => {
    // Sem internet e sem cópia guardada: os elos continuam escondidos; a próxima abertura tenta de novo.
    console.info('[links] Passagens ligadas indisponíveis agora.', error.message);
  });
}

/**
 * Mostra os botões de elo do livro que acabou de carregar (o capítulo já está na tela).
 * @param {string} bookId Livro.
 * @returns {void}
 */
function revealCrossRefButtons(bookId) {
  for (const button of document.querySelectorAll(`.verse-link-action[data-cross-ref^="${bookId}."]`)) {
    const [, chapter, number] = button.dataset.crossRef.split('.');
    button.classList.toggle('is-ready', hasCrossRefs(bookId, Number(chapter), Number(number)));
  }
  if (bookId === state.currentBookId) showCrossRefHint();
}

/**
 * Dica "NOVO" embaixo de um versículo com ligações, uma vez por aparelho (no versículo em foco,
 * se ele tiver ligações; senão, no primeiro que tiver).
 * @returns {void}
 */
function showCrossRefHint() {
  if (state.crossRefHintShown || state.simpleMode || state.globalSearch || state.activeView !== 'reader') return;
  try {
    if (localStorage.getItem(CROSS_REF_HINT_KEY)) return;
  } catch {
    return;
  }
  const buttons = [...document.querySelectorAll('#verse-list .verse-row .verse-link-action.is-ready')];
  const focused = `${state.currentBookId}.${state.currentChapter}.${state.focusedVerse}`;
  const button = buttons.find((item) => item.dataset.crossRef === focused) ?? buttons[0];
  const row = button?.closest('.verse-row');
  if (!row) return;
  state.crossRefHintShown = true;
  try {
    localStorage.setItem(CROSS_REF_HINT_KEY, 'vista');
  } catch {
    // Sem armazenamento: a dica só não volta nesta visita.
  }
  button.classList.add('is-hinted');
  const hint = document.createElement('div');
  hint.className = 'cross-ref-hint';
  hint.setAttribute('role', 'note');
  const label = document.createElement('p');
  label.className = 'cross-ref-hint-label';
  label.textContent = 'NOVO';
  const copy = document.createElement('p');
  copy.textContent = 'Toque no elo para ver as passagens da Bíblia que se ligam a este versículo.';
  hint.append(label, copy);
  row.after(hint);
}

/**
 * Nome do livro na tela; sem a lista de livros, usa o nome do arquivo BPM.
 * @param {string} bookId Livro.
 * @param {{name?: string}} [corpusBook] Livro do arquivo BPM.
 * @returns {string} Nome.
 */
function crossRefBookName(bookId, corpusBook) {
  const name = getBookName(bookId);
  return name !== bookId ? name : (corpusBook?.name || bookId);
}

/**
 * Passagens ligadas a um versículo, com rótulo e texto da BPM (do arquivo do aparelho).
 * @param {{bookId: string, chapter: number, verse: {number: number}}} target Versículo.
 * @returns {Promise<Array<{ref: object, label: string, text: string, rangeText: string, count: number}>>} Passagens.
 */
async function loadCrossRefItems(target) {
  const links = await crossRefStore.forBook(target.bookId);
  state.crossRefBooks.set(target.bookId, links);
  const refs = links.get(`${target.chapter}:${target.verse.number}`) ?? [];
  let books = [];
  if (refs.length) {
    try {
      // Texto das passagens na mesma versão do versículo de origem (BPM quando ele não diz).
      books = await getVersionBooks(target.version ?? DEFAULT_VERSION);
    } catch (error) {
      // Sem o arquivo: o painel mostra só as referências.
      console.warn('[links] Texto das passagens indisponível; aparecem só as referências.', error);
    }
  }
  const byId = new Map(books.map((book) => [book.id, book]));
  return refs.map((ref) => {
    const book = byId.get(ref.book);
    const versesOf = (chapter) => book?.chapters.find((item) => item.chapter === chapter)?.verses ?? [];
    // Até 4 versículos do trecho: o primeiro vai para a lista; o trecho, para a IA.
    const texts = [];
    for (let chapter = ref.chapter; chapter <= ref.endChapter && texts.length < 4; chapter += 1) {
      for (const verse of versesOf(chapter)) {
        const afterStart = chapter > ref.chapter || verse.number >= ref.verse;
        const beforeEnd = chapter < ref.endChapter || verse.number <= ref.endVerse;
        if (afterStart && beforeEnd && texts.length < 4) texts.push(verse.text);
      }
    }
    return {
      ref,
      label: crossRefLabel(ref, crossRefBookName(ref.book, book)),
      text: texts[0] ?? '',
      rangeText: texts.join(' '),
      count: crossRefVerseCount(ref, (chapter) => versesOf(chapter).length),
    };
  });
}

/**
 * Abre o painel "Passagens ligadas" de um versículo.
 * @param {{bookId: string, bookName: string, chapter: number, verse: {number: number, text: string}}} target Versículo.
 * @param {{filter?: 'all'|'old'|'new'}} [options] Filtro inicial (o de antes, quando volta pela "Lista").
 * @returns {Promise<void>}
 */
async function openCrossRefs(target, { filter = 'all' } = {}) {
  const version = ++state.crossRefVersion;
  const label = `${target.bookName} ${target.chapter}:${target.verse.number}`;
  state.crossRefPanel = { target, items: [], filter, expanded: false };
  elements.linksReference.textContent = label.toLocaleUpperCase('pt-BR');
  elements.linksVerse.textContent = `“${target.verse.text}”`;
  elements.linksSummary.textContent = 'Procurando as passagens ligadas...';
  elements.linksFilters.hidden = true;
  elements.linksFilters.replaceChildren();
  elements.linksList.replaceChildren();
  elements.linksMore.hidden = true;
  elements.linksStudy.hidden = true;
  if (!elements.linksDialog.open) elements.linksDialog.showModal();
  try {
    const items = await loadCrossRefItems(target);
    if (version !== state.crossRefVersion) return;
    state.crossRefPanel.items = items;
    renderCrossRefPanel();
  } catch (error) {
    if (version !== state.crossRefVersion) return;
    console.warn('[links] Não foi possível carregar as passagens ligadas.', error);
    elements.linksSummary.textContent = navigator.onLine === false
      ? 'Sem internet, e as ligações deste livro ainda não estão guardadas no aparelho. Tente de novo quando estiver on-line.'
      : 'Não foi possível carregar as passagens ligadas agora. Tente de novo.';
  }
}

/**
 * Desenha o painel: resumo, filtros por testamento, as 6 mais fortes (ou todas) e o convite ao estudo.
 * @param {{focusFilter?: string}} [options] Filtro que recebe o foco depois de redesenhar.
 * @returns {void}
 */
function renderCrossRefPanel({ focusFilter = null } = {}) {
  const panel = state.crossRefPanel;
  if (!panel) return;
  const { items, filter, target } = panel;
  const counts = countByTestament(items.map(({ ref }) => ref));
  if (!items.length) {
    elements.linksSummary.textContent = 'Este versículo não tem passagens ligadas na base que o app usa.';
    elements.linksFilters.hidden = true;
    elements.linksList.replaceChildren();
    elements.linksMore.hidden = true;
    elements.linksStudy.hidden = true;
    return;
  }
  elements.linksSummary.textContent = counts.all === 1
    ? '1 passagem da Bíblia se liga a este versículo.'
    : `${counts.all} passagens da Bíblia se ligam a este versículo. As mais fortes aparecem primeiro.`;

  // Filtros só quando há passagens dos dois testamentos.
  const chips = [['all', 'Todas', counts.all], ['old', 'Antigo Testamento', counts.old], ['new', 'Novo Testamento', counts.new]];
  elements.linksFilters.hidden = !counts.old || !counts.new;
  elements.linksFilters.replaceChildren(...chips.map(([key, name, count]) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'links-filter';
    chip.dataset.filter = key;
    chip.textContent = `${name} · ${count}`;
    chip.setAttribute('aria-pressed', String(filter === key));
    chip.addEventListener('click', () => {
      panel.filter = key;
      renderCrossRefPanel({ focusFilter: key });
    });
    return chip;
  }));

  const visible = items.filter(({ ref }) => filter === 'all' || (filter === 'old') === isOldTestament(ref.book));
  // Em "Todas", começa pelas 6 mais fortes; um filtro mostra todas as daquele testamento.
  const shown = panel.expanded || filter !== 'all' ? visible : visible.slice(0, CROSS_REFS_PREVIEW);
  elements.linksList.replaceChildren(...shown.map((item, index) => createCrossRefItem(item, () => {
    startCrossRefTrail(target, visible, index, filter);
  })));
  const remaining = visible.length - shown.length;
  elements.linksMore.hidden = remaining <= 0;
  elements.linksMore.textContent = remaining === 1 ? 'Ver mais 1 passagem' : `Ver mais ${remaining} passagens`;
  elements.linksStudy.hidden = STUDY_MODE === 'unavailable';
  elements.linksStudyButton.textContent = `Estudar ${target.bookName} ${target.chapter}:${target.verse.number} a fundo`;
  if (focusFilter) elements.linksFilters.querySelector(`[data-filter="${focusFilter}"]`)?.focus();
}

/**
 * Uma passagem da lista: referência, quantos versículos (nos trechos), começo do texto e a seta.
 * @param {{label: string, text: string, count: number}} item Passagem.
 * @param {Function} onOpen Abre a passagem no leitor.
 * @returns {HTMLLIElement} Item da lista.
 */
function createCrossRefItem(item, onOpen) {
  const entry = document.createElement('li');
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'links-item';
  const copy = document.createElement('span');
  copy.className = 'links-item-copy';
  const head = document.createElement('span');
  head.className = 'links-item-head';
  const reference = document.createElement('span');
  reference.className = 'links-item-ref';
  reference.textContent = item.label;
  head.append(reference);
  if (item.count > 1) {
    const count = document.createElement('span');
    count.className = 'links-item-count';
    count.textContent = `${item.count} versículos`;
    head.append(count);
  }
  copy.append(head);
  if (item.text) {
    const text = document.createElement('span');
    text.className = 'links-item-text';
    // Trecho: mostra o primeiro versículo e "…" (o resto aparece no leitor).
    text.textContent = item.count > 1 ? `${item.text} …` : item.text;
    copy.append(text);
  }
  const arrow = document.createElement('span');
  arrow.className = 'links-item-arrow';
  arrow.setAttribute('aria-hidden', 'true');
  button.append(copy, arrow);
  button.addEventListener('click', onOpen);
  entry.append(button);
  return entry;
}

/**
 * Fecha o painel e descarta carregamentos atrasados.
 * @returns {void}
 */
function closeCrossRefs() {
  state.crossRefVersion += 1;
  if (elements.linksDialog.open) elements.linksDialog.close();
}

/**
 * Começa a percorrer as passagens: abre uma no leitor e mostra a barra "Voltar para ...".
 * @param {{bookId: string, bookName: string, chapter: number, verse: {number: number, text: string}}} origin Versículo de origem.
 * @param {Array<{ref: object, label: string}>} items Passagens na ordem da lista vista.
 * @param {number} index Passagem tocada.
 * @param {'all'|'old'|'new'} [filter] Filtro da lista, para a "Lista" voltar igual.
 * @returns {void}
 */
function startCrossRefTrail(origin, items, index, filter = 'all') {
  state.crossRefTrail = {
    origin,
    originLabel: `${origin.bookName} ${origin.chapter}:${origin.verse.number}`,
    items: items.map(({ ref, label }) => ({ ref, label })),
    index,
    filter,
  };
  closeCrossRefs();
  goToCrossRef(index);
}

/**
 * Abre no leitor a passagem de número index do caminho atual.
 * @param {number} index Posição na lista.
 * @returns {void}
 */
function goToCrossRef(index) {
  const trail = state.crossRefTrail;
  const item = trail?.items[index];
  if (!item) return;
  trail.index = index;
  openVerse(item.ref.book, item.ref.chapter, item.ref.verse);
}

/**
 * Mostra ou esconde a barra de volta e atualiza "Ligação i de n" e "Próxima: ...".
 * @returns {void}
 */
function renderCrossRefTrail() {
  const trail = state.crossRefTrail;
  const show = Boolean(trail) && !state.globalSearch;
  elements.crossRefBar.hidden = !show;
  if (!show) return;
  elements.crossRefBackLabel.textContent = `Voltar para ${trail.originLabel}`;
  elements.crossRefPosition.textContent = `Ligação ${trail.index + 1} de ${trail.items.length}`;
  const next = trail.items[trail.index + 1];
  elements.crossRefNext.hidden = !next;
  elements.crossRefNextLabel.textContent = next ? `Próxima: ${next.label}` : '';
}

/**
 * Sai do caminho das passagens: volta ao versículo de origem ou só fecha a barra.
 * @param {{goBack: boolean}} options goBack: abre de novo o versículo de origem.
 * @returns {void}
 */
function leaveCrossRefTrail({ goBack }) {
  const trail = state.crossRefTrail;
  state.crossRefTrail = null;
  if (!trail) return;
  if (goBack) {
    openVerse(trail.origin.bookId, trail.origin.chapter, trail.origin.verse.number);
  } else {
    renderChapter();
  }
}

/**
 * Lista de passagens ligadas que vai para a IA no "versículo a fundo" (texto na versão do versículo, cortado).
 * Guarda as referências em state.studyLinks para o cartão "Ligações na Bíblia".
 * @param {{bookId?: string, chapter: number, verse: {number: number}}} target Versículo do estudo.
 * @returns {Promise<string>} Lista pronta, ou '' quando não há (o estudo segue sem ela).
 */
async function findStudyLinks(target) {
  if (!target.bookId) return '';
  try {
    const items = await loadCrossRefItems(target);
    if (!items.length) return '';
    state.studyLinks = { target, refs: items.map(({ ref }) => ref) };
    return formatLinksForStudy(items.map(({ label, rangeText, text }) => ({ label, text: rangeText || text })), MAX_VERSE_LINKS_LENGTH);
  } catch (error) {
    console.warn('[study] Passagens ligadas indisponíveis; o estudo segue sem a lista.', error);
    return '';
  }
}

/**
 * Rola até o versículo que foi aberto a partir de uma lista pessoal.
 * @returns {void}
 */
function scrollToFocusedVerse() {
  // Deixa o CSS aplicar animação apenas quando a preferência do sistema permitir.
  document.querySelector(`#verse-${state.currentBookId}-${state.currentChapter}-${state.focusedVerse}`)?.scrollIntoView({ behavior: 'auto', block: 'center' });
}

/**
 * Cria um estado vazio reutilizável em listas sem itens.
 * @param {string} message Orientação exibida à pessoa usuária.
 * @returns {HTMLElement} Elemento de estado vazio.
 */
function createEmptyState(message) {
  const empty = document.createElement('p');
  empty.className = 'empty-state';
  empty.textContent = message;
  return empty;
}

/**
 * Junta tudo o que é da pessoa neste aparelho num backup (o mesmo formato do arquivo e da troca
 * de aparelho): favoritos, anotações, marcas, planos, grupo, posição, ofensiva, capítulos lidos,
 * devocionais e preferências.
 * @returns {object} Backup (createBackup).
 */
function buildLocalBackup() {
  // O formato antigo guardava os dias do plano de 7 dias: continua saindo, do plano "Sete dias de esperança".
  const legacy = state.plans.data.progress['esperanca-7'];
  return createBackup({
    favorites: state.favorites,
    notes: state.notes,
    completedDays: legacy ? Array.from({ length: Math.min(legacy.done, 7) }, (_, index) => index + 1) : state.completedDays,
    position: state.position,
    plans: state.plans.data,
    // Grupo de leitura: com ele, o backup leva também o acesso ao grupo (a chave do membro).
    group: groupBackup(state.group.data),
    // Marca-texto: sai sempre (vazio quer dizer "sem marcas" para quem importar).
    highlights: state.highlights,
    // Ofensiva, capítulos lidos (mapa da leitura) e preferências (tema, letra, modo simples, voz).
    streak: state.streak,
    readingLog: getReadingLog(),
    // Devocionais lidos, guardados e a direção escolhida (de quem já usou).
    devotionals: state.devotional.mine.updatedAt ? state.devotional.mine : null,
    preferences: collectPreferences(localStorage),
  });
}

/**
 * Gera um arquivo JSON com todas as coleções locais e a posição atual.
 * @returns {void}
 */
function exportLocalBackup() {
  const backup = buildLocalBackup();
  const file = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = `biblia-viva-backup-${new Date().toISOString().slice(0, 10)}.json`;
  link.hidden = true;
  document.body.append(link);
  link.click();
  window.setTimeout(() => {
    link.remove();
    URL.revokeObjectURL(url);
  }, 1000);
  showStatus('Backup local exportado.');
}

/**
 * Confere um backup (do arquivo ou da troca de aparelho) antes de qualquer gravação.
 * @param {unknown} parsed Conteúdo já lido do JSON.
 * @returns {Promise<object>} Backup conferido (validateBackup).
 */
async function prepareBackup(parsed) {
  const availableBookIds = state.books.length ? state.books.map((book) => book.id) : null;
  const backup = validateBackup(parsed, availableBookIds);
  if (backup.position && state.books.length) {
    const chapters = await getChapters(backup.position.bookId);
    if (!chapters.some((item) => Number(item.chapter) === backup.position.chapter)) {
      throw new TypeError('O backup aponta para um capítulo que não existe.');
    }
  }
  return backup;
}

/**
 * Grava um backup conferido neste aparelho, substituindo os dados locais. O que o backup não traz
 * (backup antigo sem marcas, ofensiva ou preferências) fica como está. Quem chama recarrega a
 * página depois (reloadWithNotice), para cada parte do app ler os dados novos do zero.
 * @param {object} backup Backup de prepareBackup.
 * @returns {Promise<void>}
 */
async function applyBackup(backup) {
  closeHighlightPalette();
  // Marca-texto: as do backup; backup antigo (sem o campo) mantém as marcas atuais.
  const highlights = backup.highlights ?? state.highlights;
  // Uma única chamada setItem substitui tudo ou deixa o snapshot anterior intacto.
  persistSnapshot(localStorage, DATA_STORAGE_KEY, {
    version: 1,
    favorites: backup.favorites,
    notes: backup.notes,
    completedDays: backup.completedDays,
    position: backup.position,
    ...(Object.keys(highlights).length > 0 ? { highlights } : {}),
  });
  state.favorites = backup.favorites;
  state.notes = backup.notes;
  state.completedDays = backup.completedDays;
  state.position = backup.position;
  state.highlights = highlights;
  // Planos: os do backup; backup antigo (sem planos) traz só os dias do plano de 7 dias.
  await state.plans.ready;
  const importedPlans = backup.plans
    ? normalizePlanState(backup.plans, state.plans.list)
    : migrateLegacyProgress(emptyPlanState(), backup.completedDays, state.plans.list, planToday());
  await savePlans({ ...importedPlans, notifyMode: backup.plans ? importedPlans.notifyMode : state.plans.data.notifyMode });
  // Grupo de leitura do backup (backup sem grupo não tira ninguém do grupo atual).
  await state.group.ready;
  const importedGroup = backup.group ? normalizeGroupState(backup.group) : null;
  if (state.group.enabled && isInGroup(importedGroup)) {
    await saveGroup({ ...importedGroup, pendentes: [], visao: null, visaoEm: null });
  }
  // Ofensiva, capítulos lidos e preferências (backups novos e troca de aparelho).
  if (backup.streak) {
    state.streak = backup.streak;
    saveStreak();
  }
  if (backup.readingLog) {
    state.readingLog = backup.readingLog;
    saveReadingLog();
  }
  if (backup.devotionals) changeDevotionals(() => backup.devotionals);
  if (backup.preferences) {
    applyPreferences(localStorage, backup.preferences);
  }
}

/** Chave do aviso que aparece depois de recarregar (importação e troca de aparelho). */
const RELOAD_NOTICE_KEY = 'biblia-viva:aviso-recarga';

/**
 * Recarrega a página e mostra um aviso quando ela voltar.
 * @param {string} message Aviso.
 * @returns {void}
 */
function reloadWithNotice(message) {
  try {
    sessionStorage.setItem(RELOAD_NOTICE_KEY, message);
  } catch {
    // Sem sessionStorage: recarrega sem o aviso.
  }
  window.location.reload();
}

/**
 * Tira o aviso deixado antes de recarregar (lido uma vez, logo ao abrir).
 * @returns {string|null} Aviso.
 */
function takeReloadNotice() {
  try {
    const message = globalThis.sessionStorage?.getItem(RELOAD_NOTICE_KEY) ?? null;
    globalThis.sessionStorage?.removeItem(RELOAD_NOTICE_KEY);
    return message;
  } catch {
    return null;
  }
}

/**
 * Aviso de "importado"/"chegou do outro aparelho" esperando a primeira carga terminar.
 * Sai sem aparecer se, nesse meio tempo, a pessoa fizer outra importação ou aparecer um erro.
 */
let pendingReloadNotice = takeReloadNotice();

/**
 * Mostra o aviso deixado antes de recarregar (uma vez).
 * @returns {void}
 */
function showReloadNotice() {
  const message = pendingReloadNotice;
  pendingReloadNotice = null;
  if (message) {
    showStatus(message);
    // O navegador volta a página para onde estava (o rodapé): sobe até o aviso.
    window.scrollTo({ top: 0, behavior: 'auto' });
  }
}

/**
 * Valida o arquivo inteiro antes da confirmação e da única gravação no armazenamento.
 * @param {File} file Arquivo selecionado pela pessoa usuária.
 * @returns {Promise<void>}
 */
async function importLocalBackup(file) {
  // Uma importação nova: o aviso da anterior (se ainda não apareceu) não serve mais.
  pendingReloadNotice = null;
  try {
    const parsed = JSON.parse(await file.text());
    const backup = await prepareBackup(parsed);

    const summary = [
      `Favoritos: ${backup.favorites.length}`,
      // Backup antigo não tem marca-texto: as marcas atuais ficam como estão.
      backup.highlights ? `marcações: ${Object.keys(backup.highlights).length}` : 'marcações atuais mantidas',
      `anotações: ${Object.keys(backup.notes).length}`,
      `dias concluídos: ${backup.completedDays.length}`,
      backup.position
        ? `posição: ${backup.position.bookId} ${backup.position.chapter}`
        : 'sem posição salva',
    ].join(' · ');
    if (!window.confirm(`Importar este backup substituirá os dados locais atuais. ${summary}. Deseja continuar?`)) {
      showStatus('Importação cancelada; seus dados não foram alterados.');
      return;
    }

    await applyBackup(backup);
    reloadWithNotice('Backup importado; os dados locais anteriores foram substituídos.');
  } catch (error) {
    console.error('[storage] Falha ao importar o backup.', error);
    let message = error.message || 'Não foi possível importar o backup. Seus dados não foram alterados.';
    if (error instanceof SyntaxError) {
      message = 'O arquivo selecionado não contém JSON válido. Seus dados não foram alterados.';
    } else if (error instanceof DOMException) {
      message = 'O navegador não permitiu salvar o backup importado. Seus dados atuais foram mantidos.';
    }
    showStatus(message, true);
  }
}

/**
 * Cria os botões acessíveis dos temas e conecta cada tema à busca local.
 * @returns {void}
 */
function renderTopicChoices() {
  elements.topicCount.textContent = `${bibleTopics.length} temas`;
  const buttons = bibleTopics.map((topic) => {
    const button = document.createElement('button');
    button.className = `topic-chip${topic.id === state.selectedTopicId ? ' is-selected' : ''}`;
    button.type = 'button';
    button.textContent = topic.label;
    button.dataset.topicId = topic.id;
    button.setAttribute('aria-pressed', String(topic.id === state.selectedTopicId));
    button.addEventListener('click', () => selectBibleTopic(topic));
    return button;
  });
  elements.topicGrid.replaceChildren(...buttons);
}

/**
 * Busca no corpus completo os versos relacionados ao tema selecionado.
 * @param {{id: string, label: string, terms: string[], distinguishAccents?: boolean}} topic Tema e termos associados.
 * @returns {void}
 */
function selectBibleTopic(topic) {
  // Os temas buscam sempre na BPM: as palavras de cada tema foram escolhidas no texto dela.
  if (state.bpmBooks.length === 0) {
    showStatus('A busca por temas não está disponível. Confira se o corpus local foi carregado.', true);
    return;
  }
  const page = searchBibleByTerms(state.bpmBooks, topic.terms, {
    offset: 0,
    limit: 50,
    distinguishAccents: topic.distinguishAccents,
  });
  state.selectedTopicId = topic.id;
  state.topicSearch = { topic, total: page.total, results: page.results };
  learnFrom(TOPIC_SUBJECTS[topic.id], SIGNAL.topic);
  for (const button of elements.topicGrid.querySelectorAll('.topic-chip')) {
    const isSelected = button.dataset.topicId === topic.id;
    button.classList.toggle('is-selected', isSelected);
    button.setAttribute('aria-pressed', String(isSelected));
  }
  renderTopicResults();
  showStatus('');
  // A rolagem automática respeita o movimento reduzido e a posição reservada no layout móvel.
  elements.topicResults.scrollIntoView({ behavior: 'auto', block: 'start' });
}

/**
 * Renderiza a página atual do tema com referências navegáveis e ações por versículo.
 * @returns {void}
 */
function renderTopicResults() {
  if (!state.topicSearch) {
    elements.topicResults.hidden = true;
    return;
  }
  const { topic, total, results } = state.topicSearch;
  elements.topicResults.hidden = false;
  elements.topicResultsTitle.textContent = topic.label;
  elements.topicResultsTotal.textContent = `${total} ${total === 1 ? 'versículo' : 'versículos'}`;
  elements.topicResultsSummary.textContent = total === 0
    ? 'Não encontramos correspondências para este tema no texto da tradução BPM.'
    : `Mostrando ${results.length} de ${total} versículos encontrados. Use “Carregar mais” para percorrer todos os resultados.`;
  elements.topicResultsList.replaceChildren();

  if (results.length === 0) {
    const emptyState = document.createElement('p');
    emptyState.className = 'empty-state';
    emptyState.textContent = 'Tente outro tema para explorar mais passagens.';
    elements.topicResultsList.append(emptyState);
  }

  for (const result of results) {
    const entry = document.createElement('article');
    entry.className = 'topic-result';
    const reference = document.createElement('button');
    reference.className = 'reference-link topic-reference';
    reference.type = 'button';
    reference.textContent = `${result.bookName} ${result.chapter}:${result.number}`;
    reference.addEventListener('click', () => openVerse(result.bookId, result.chapter, result.number));
    const verseRow = createVerseRow(result, result.bookName, result.bookId, result.chapter);
    verseRow.id = `topic-verse-${result.bookId}-${result.chapter}-${result.number}`;
    entry.append(reference, verseRow);
    elements.topicResultsList.append(entry);
  }

  const remaining = total - results.length;
  elements.topicLoadMore.hidden = remaining <= 0;
  elements.topicLoadMore.textContent = `Carregar mais ${Math.min(50, remaining)} versículos`;
}

/**
 * Carrega a próxima página do tema sem repetir os versos já exibidos.
 * @returns {void}
 */
function loadMoreTopicResults() {
  if (!state.topicSearch || state.topicSearch.results.length >= state.topicSearch.total) {
    return;
  }
  const { topic, results } = state.topicSearch;
  const page = searchBibleByTerms(state.bpmBooks, topic.terms, {
    offset: results.length,
    limit: 50,
    distinguishAccents: topic.distinguishAccents,
  });
  results.push(...page.results);
  renderTopicResults();
}

/**
 * Cria os botões de emoção ("Como você está se sentindo hoje?") na tela inicial.
 * Cada botão tem cor própria pelo atributo data-emotion (definida no CSS).
 * @returns {void}
 */
function renderMoodChoices() {
  const buttons = emotions.map((emotion) => {
    const button = document.createElement('button');
    button.className = 'mood-chip';
    button.type = 'button';
    button.dataset.emotion = emotion.id;
    // Avisa leitores de tela que o botão abre uma janela.
    button.setAttribute('aria-haspopup', 'dialog');
    const emoji = document.createElement('span');
    emoji.className = 'mood-chip-emoji';
    emoji.setAttribute('aria-hidden', 'true');
    emoji.textContent = emotion.emoji;
    const label = document.createElement('span');
    label.className = 'mood-chip-label';
    label.textContent = emotion.label;
    button.append(emoji, label);
    button.addEventListener('click', () => openMoodSheet(emotion));
    return button;
  });
  elements.moodGrid.replaceChildren(...buttons);
}

/**
 * Lê o "baralho" de cada emoção salvo neste navegador.
 * É só uma conveniência: se o armazenamento falhar ou vier inválido, começa do zero sem avisar.
 * @returns {Record<string, {deck?: string[], last?: string[], welcome?: number, prayer?: number}>} Histórico por emoção.
 */
function readMoodHistory() {
  try {
    const value = JSON.parse(localStorage.getItem(MOOD_STORAGE_KEY) || '{}');
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch (error) {
    console.warn('[mood] Histórico de versículos ignorado.', error);
    return {};
  }
}

/**
 * Guarda o histórico de sorteio de uma emoção (versículos, frase e oração da última vez).
 * Se o navegador não permitir salvar, o sorteio continua funcionando só nesta visita.
 * @param {string} emotionId Emoção.
 * @param {object} entry Novo estado da emoção.
 * @returns {void}
 */
function saveMoodHistory(emotionId, entry) {
  state.moodHistory ??= readMoodHistory();
  state.moodHistory[emotionId] = { ...state.moodHistory[emotionId], ...entry };
  try {
    localStorage.setItem(MOOD_STORAGE_KEY, JSON.stringify(state.moodHistory));
  } catch (error) {
    console.warn('[mood] Não foi possível salvar o histórico de versículos.', error);
  }
}

/**
 * Abre a janela de acolhimento da emoção: frase curta, versículos e oração.
 * A cada abertura, frase, oração e versículos são sorteados sem repetir os da última vez.
 * Os versículos vêm do corpus local; enquanto ele carrega, a janela já mostra o acolhimento.
 * @param {object} emotion Emoção escolhida (de src/emotions.mjs).
 * @returns {Promise<void>}
 */
async function openMoodSheet(emotion) {
  state.moodHistory ??= readMoodHistory();
  const previous = state.moodHistory[emotion.id] ?? {};
  stopSpeaking();
  state.moodEmotion = emotion;
  learnFrom(EMOTION_SUBJECTS[emotion.id], SIGNAL.emotion);
  elements.moodSheet.dataset.emotion = emotion.id;
  elements.moodSheetEmoji.textContent = emotion.emoji;
  elements.moodSheetLabel.textContent = emotion.label;

  // Frase de acolhimento e oração variam, sem repetir as da última abertura.
  const welcome = pickVariantIndex(emotion.welcomes.length, previous.welcome);
  const prayer = pickVariantIndex(emotion.prayers.length, previous.prayer);
  saveMoodHistory(emotion.id, { welcome, prayer });
  state.moodPrayer = emotion.prayers[prayer];
  elements.moodWelcome.textContent = emotion.welcomes[welcome];
  // Uma linha por frase; o CSS mantém as quebras com white-space: pre-line.
  elements.moodPrayerText.textContent = state.moodPrayer.join('\n');
  elements.moodPrayerListen.hidden = !speech;
  setListenButton(elements.moodPrayerListen, false, 'a oração', 'Ouvir oração');
  if (!elements.moodSheet.open) {
    elements.moodSheet.showModal();
  }
  elements.moodSheet.scrollTop = 0;
  await showMoodVerses(emotion);
}

/**
 * Sorteia e mostra os próximos versículos da emoção (baralho salvo no navegador).
 * Usada ao abrir a janela e no botão "Mostrar outros versículos".
 * @param {object} emotion Emoção aberta.
 * @param {{fromButton?: boolean}} [options] fromButton: rola até a lista nova e leva o foco para ela.
 * @returns {Promise<void>}
 */
async function showMoodVerses(emotion, { fromButton = false } = {}) {
  const version = ++state.moodVersion;
  state.moodHistory ??= readMoodHistory();
  const draw = drawPassages(emotion, state.moodHistory[emotion.id]);
  saveMoodHistory(emotion.id, draw.saved);
  // A lista vai ser trocada: para a leitura de versículo, mas deixa a oração continuar.
  if (state.speaking?.key.startsWith('verse:')) {
    stopSpeaking();
  }
  elements.moodMore.hidden = true;
  elements.moodVerses.replaceChildren();
  elements.moodStatus.textContent = 'Preparando os versículos...';

  try {
    const books = await getLocalCorpus();
    // Outra emoção foi aberta (ou a janela fechou) enquanto o corpus carregava.
    if (version !== state.moodVersion) {
      return;
    }
    const passages = resolvePassages(
      draw.passages,
      books,
      // Usa o mesmo nome de livro do leitor quando a lista da API já carregou.
      (bookId, fallback) => state.books.find((book) => book.id === bookId)?.name || fallback,
    );
    if (passages.length === 0) {
      throw new Error('Nenhum trecho da emoção foi encontrado no corpus.');
    }
    elements.moodVerses.replaceChildren(...passages.map(createMoodVerseItem));
    elements.moodStatus.textContent = '';
    elements.moodMore.hidden = false;
    if (fromButton) {
      // A lista nova fica acima do botão: volta para o começo dela e anuncia a troca.
      elements.moodSheet.scrollTop = Math.max(0, elements.moodVerses.offsetTop - 16);
      elements.moodVerses.focus({ preventScroll: true });
    }
  } catch (error) {
    if (version !== state.moodVersion) {
      return;
    }
    console.error('[mood] Não foi possível preparar os versículos.', error);
    elements.moodStatus.textContent = 'Não foi possível carregar os versículos agora. Atualize a página e tente de novo.';
  }
}

/**
 * Cria um item da lista de versículos com as ações Favoritar, Ouvir e Compartilhar.
 * O texto entra como textContent, sem interpretar HTML.
 * @param {{bookId: string, bookName: string, chapter: number, number: number, endNumber?: number, verses: Array<object>, text: string}} passage Trecho já resolvido.
 * @returns {HTMLLIElement} Item da lista.
 */
function createMoodVerseItem(passage) {
  const reference = formatPassageReference(passage);
  const item = document.createElement('li');
  item.className = 'mood-verse';

  const text = document.createElement('blockquote');
  text.className = 'mood-verse-text';
  text.textContent = passage.text;

  const footer = document.createElement('div');
  footer.className = 'mood-verse-footer';

  // A referência abre o capítulo no leitor, com o versículo em destaque.
  const referenceButton = document.createElement('button');
  referenceButton.className = 'reference-link mood-verse-reference';
  referenceButton.type = 'button';
  referenceButton.textContent = reference;
  referenceButton.setAttribute('aria-label', `Abrir ${reference} na leitura`);
  referenceButton.addEventListener('click', () => {
    closeMoodSheet();
    openVerse(passage.bookId, passage.chapter, passage.number);
  });

  const actions = document.createElement('div');
  actions.className = 'mood-verse-actions';

  const favoriteButton = document.createElement('button');
  favoriteButton.className = 'mood-action';
  favoriteButton.type = 'button';
  renderMoodFavorite(favoriteButton, passage, reference);
  favoriteButton.addEventListener('click', () => toggleMoodFavorite(passage, favoriteButton, reference));
  actions.append(favoriteButton);

  if (speech) {
    const listenButton = document.createElement('button');
    listenButton.className = 'mood-action';
    listenButton.type = 'button';
    setListenButton(listenButton, false, reference);
    const key = `verse:${reference}`;
    listenButton.addEventListener('click', () => toggleSpeech(key, toSpokenPassage(passage), listenButton, reference));
    actions.append(listenButton);
  }

  const shareButton = document.createElement('button');
  shareButton.className = 'mood-action';
  shareButton.type = 'button';
  shareButton.textContent = '↗ Compartilhar';
  shareButton.setAttribute('aria-label', `Compartilhar ${reference}`);
  shareButton.addEventListener('click', () => {
    // O diálogo de compartilhamento abre por cima desta janela; ao fechá-lo, a pessoa volta para cá.
    shareVerse({
      bookId: passage.bookId,
      bookName: passage.bookName,
      chapter: passage.chapter,
      number: passage.number,
      ...(passage.endNumber ? { endNumber: passage.endNumber } : {}),
      text: passage.text,
      verses: passage.verses,
    });
  });
  actions.append(shareButton);

  footer.append(referenceButton, actions);
  item.append(text, footer);
  return item;
}

/**
 * Atualiza o botão de favorito de um trecho conforme os favoritos salvos.
 * @param {HTMLButtonElement} button Botão do trecho.
 * @param {object} passage Trecho exibido.
 * @param {string} reference Referência legível, usada no rótulo acessível.
 * @returns {void}
 */
function renderMoodFavorite(button, passage, reference) {
  const saved = isPassageFavorite(state.favorites, passage);
  button.textContent = saved ? '♥ Salvo' : '♡ Favoritar';
  button.classList.toggle('is-saved', saved);
  button.setAttribute('aria-pressed', String(saved));
  button.setAttribute('aria-label', saved ? `Remover ${reference} dos favoritos` : `Favoritar ${reference}`);
}

/**
 * Salva ou remove o trecho inteiro dos favoritos (versículo a versículo, como no restante do app).
 * Só muda a tela depois que a gravação local deu certo.
 * @param {object} passage Trecho exibido.
 * @param {HTMLButtonElement} button Botão que foi tocado.
 * @param {string} reference Referência legível.
 * @returns {void}
 */
function toggleMoodFavorite(passage, button, reference) {
  const nextFavorites = togglePassageFavorites(state.favorites, passage);
  if (!persistValue(STORAGE_KEYS.favorites, nextFavorites)) {
    // A mensagem do topo fica atrás da janela; repete o aviso aqui dentro.
    elements.moodStatus.textContent = 'Não foi possível salvar nos favoritos. Verifique as configurações de armazenamento do navegador.';
    return;
  }
  state.favorites = nextFavorites;
  elements.moodStatus.textContent = '';
  renderMoodFavorite(button, passage, reference);
  // Mantém corações do leitor, contador e página de favoritos sincronizados.
  if (state.currentVerses.length > 0 || state.globalSearch) {
    renderChapter();
  }
  renderFavorites();
}

/**
 * Ajusta texto e acessibilidade de um botão de ouvir.
 * @param {HTMLButtonElement} button Botão.
 * @param {boolean} playing true enquanto a voz está lendo.
 * @param {string} subject O que será lido (referência ou "a oração"), para o rótulo acessível.
 * @param {string} [idleText] Texto do botão parado.
 * @returns {void}
 */
function setListenButton(button, playing, subject, idleText = 'Ouvir') {
  button.textContent = playing ? '■ Parar' : `▶ ${idleText}`;
  button.classList.toggle('is-playing', playing);
  button.setAttribute('aria-pressed', String(playing));
  button.setAttribute('aria-label', playing ? `Parar a leitura de ${subject}` : `Ouvir ${subject} em voz alta`);
}

/**
 * Lê um texto em voz alta com voz calma; tocar de novo no mesmo botão para a leitura.
 * Só uma leitura por vez: começar outra interrompe a anterior.
 * @param {string} key Identifica o que está sendo lido.
 * @param {string} text Texto a falar.
 * @param {HTMLButtonElement} button Botão que controla esta leitura.
 * @param {string} subject Referência ou "a oração", para os rótulos.
 * @param {string} [idleText] Texto do botão parado.
 * @returns {void}
 */
function toggleSpeech(key, text, button, subject, idleText = 'Ouvir') {
  if (!speech) {
    return;
  }
  // Uma leitura por vez: ouvir uma emoção encerra o "Ouvir capítulo".
  stopListening();
  const sameItem = state.speaking?.key === key;
  stopSpeaking();
  if (sameItem) {
    return;
  }
  const utterance = new globalThis.SpeechSynthesisUtterance(text);
  // Mesma voz e velocidade escolhidas em "Voz e velocidade" (padrão: voz calma).
  applyListenVoice(utterance);
  const current = { key, button, subject, idleText };
  const finish = () => {
    // Ignora o fim de uma leitura antiga que foi cancelada para começar outra.
    if (state.speaking === current) {
      state.speaking = null;
      setListenButton(button, false, subject, idleText);
    }
  };
  utterance.addEventListener('end', finish);
  utterance.addEventListener('error', finish);
  state.speaking = current;
  setListenButton(button, true, subject, idleText);
  speech.speak(utterance);
}

/**
 * Interrompe a leitura em voz alta, se houver, e volta o botão ao estado parado.
 * @returns {void}
 */
function stopSpeaking() {
  if (!state.speaking) {
    return;
  }
  const { button, subject, idleText } = state.speaking;
  state.speaking = null;
  setListenButton(button, false, subject, idleText);
  speech?.cancel();
}

/**
 * Fecha a janela de acolhimento. O evento "close" cuida de parar a voz.
 * @returns {void}
 */
function closeMoodSheet() {
  if (elements.moodSheet.open) {
    elements.moodSheet.close();
  }
}

/**
 * Alterna a seção visível e atualiza a navegação lateral.
 * @param {'today' | 'devotional' | 'reader' | 'topics' | 'favorites' | 'plan' | 'progress'} view Seção a mostrar (em "plan", catálogo ou página do plano).
 * @returns {void}
 */
function activateView(view) {
  state.activeView = view;
  // O CSS usa para esconder a busca do topo na página "Hoje" e nos devocionais.
  document.documentElement.dataset.view = view;
  if (view === 'today') renderTodayContinue();
  for (const section of document.querySelectorAll('.view')) {
    const isActive = section.id === `${view}-view`;
    section.classList.toggle('is-visible', isActive);
    section.hidden = !isActive;
  }
  for (const button of document.querySelectorAll('.nav-item')) {
    button.classList.toggle('is-active', button.dataset.view === view);
  }
  if (view === 'favorites') {
    state.removedStudy = null;
    renderFavorites();
    renderHighlights();
    renderStudies();
    refreshStudies();
  }
  if (view === 'plan') {
    renderPlansView();
  }
  if (view === 'topics') {
    renderTopicResults();
  }
  if (view === 'progress') {
    renderReadingMap();
  }
  if (view === 'devotional') {
    renderDevotionalView();
  }
}

/**
 * Aplica busca por referência ou pesquisa textual local em todo o corpus disponível.
 * @param {string} query Consulta já aparada.
 * @param {number} searchRequestVersion Versão que impede buscas antigas de sobrescrever a atual.
 * @param {ReturnType<typeof readReference>} [reference] Referência, quando ela veio no meio de outras palavras.
 * @returns {Promise<void>}
 */
async function runSearch(query, searchRequestVersion, reference = readReference(query, state.books)) {
  if (searchRequestVersion !== state.searchRequestVersion) {
    return;
  }
  if (reference) {
    if (reference.chapter < 1
        || (reference.firstVerse !== null && reference.firstVerse < 1)
        || (reference.lastVerse !== null && reference.lastVerse < reference.firstVerse)) {
      throw new Error('A referência contém um capítulo ou versículo inválido.');
    }
    state.globalSearch = null;
    const chapters = await getChapters(reference.book);
    if (searchRequestVersion !== state.searchRequestVersion) {
      return;
    }
    // Livro de um capítulo só (Obadias, Filemom, 2 e 3 João, Judas): "Judas 5" é o versículo 5.
    if (chapters.length === 1 && reference.firstVerse === null && reference.chapter > 1) {
      reference.firstVerse = reference.chapter;
      reference.lastVerse = reference.chapter;
      reference.chapter = Number(chapters[0].chapter);
    }
    if (!chapters.some((item) => Number(item.chapter) === reference.chapter)) {
      throw new Error('Esse capítulo não existe na Bíblia selecionada.');
    }
    const chapterOptions = { searchRequestVersion };
    if (reference.firstVerse !== null) {
      chapterOptions.focusVerse = reference.firstVerse;
    }
    // A busca pode ter vindo de outra aba (Temas, Favoritos...): o resultado aparece no leitor.
    activateView('reader');
    const loaded = await loadChapter(reference.book, reference.chapter, chapterOptions);
    if (!loaded) {
      return;
    }
    if (searchRequestVersion !== state.searchRequestVersion) {
      return;
    }
    elements.searchInput.value = query;
    // Com versículo ("João 3:16"), loadChapter já centraliza o versículo; só com o capítulo
    // ("Salmos 23"), a tela desce até o capítulo aberto.
    showSearchResult({ scroll: reference.firstVerse === null });
    if (reference.firstVerse !== null) {
      const matches = state.currentVerses.filter((verse) => verse.number >= reference.firstVerse && verse.number <= reference.lastVerse);
      if (matches.length === 0) {
        throw new Error('O versículo indicado não existe neste capítulo.');
      }
      state.searchMatches = matches;
      renderChapter();
      elements.searchSummaryText.textContent = `Resultado para ${query}`;
      hideSearchButtons();
      elements.searchSummary.hidden = false;
    }
    return;
  }

  if (state.searchBooks.length === 0) {
    throw new Error('A busca global local não está disponível. Confira se o arquivo do corpus está presente.');
  }
  learnFromSearch(query);
  await searchText(query, searchRequestVersion);
}

/** Quanto a busca pode demorar antes de a tela dizer "Procurando…", em milissegundos. */
const SEARCHING_DELAY = 250;

/** O arquivo desta versão já está guardado neste aparelho? */
const isVersionSaved = async (id) => Boolean(await globalThis.caches?.match(versionFileUrl(id)).catch(() => null));
const isOldVersionSaved = () => isVersionSaved(OLD_VERSION);

/**
 * Busca por palavra, por nome de passagem e pela frase do jeito que a pessoa lembra (src/bible-search.mjs).
 * A Almeida de 1911 só é baixada quando a busca por palavra não acha nada: cerca de 1,2 MB, uma vez; depois fica guardada.
 */
const bibleSearch = createBibleSearch({
  readBpm: () => state.bpmBooks,
  readOld: async () => {
    if (state.version === OLD_VERSION) return state.searchBooks;
    // Com a economia de dados do celular ligada, usa só o que já estiver guardado.
    if (navigator.connection?.saveData && !(await isOldVersionSaved())) return null;
    return fetchVersionBooks(OLD_VERSION);
  },
  readChosen: () => state.dailyList,
});

/**
 * Deixa a busca por frase pronta enquanto a pessoa digita. A Almeida de 1911 só entra agora se já estiver guardada: baixar, só
 * quando a busca precisar dela.
 * @returns {Promise<void>}
 */
async function prepareSearch() {
  if (await bibleSearch.prepare() && await isOldVersionSaved()) await bibleSearch.prepareOld();
}

/**
 * Procura um texto e mostra o que achou. Se a pessoa abrir um capítulo ou fizer outra busca antes de terminar, esta não aparece.
 * @param {string} query Texto digitado.
 * @param {number} searchRequestVersion Número desta busca.
 * @param {{limit?: number, move?: boolean}} [options] limit: tamanho da página; move: leva a tela até o resultado (false na troca de versão).
 * @returns {Promise<void>}
 */
async function searchText(query, searchRequestVersion, { limit = 50, move = true } = {}) {
  const { version, requestVersion } = state;
  const waiting = () => searchRequestVersion === state.searchRequestVersion && requestVersion === state.requestVersion && version === state.version;
  let view = state.activeView;
  /** Troca o que está na tela. Quem foi para outra página enquanto a busca procurava não é trazido de volta. */
  const show = (found) => {
    state.searchMatches = null;
    state.searchTerm = '';
    state.globalSearch = found;
    const stayed = state.activeView === view;
    if (move && stayed) activateView('reader');
    view = state.activeView;
    renderChapter();
    // A busca fica no alto da página; a lista aparece lá embaixo. A tela desce até ela.
    if (move && stayed) showSearchResult({ scroll: true });
  };
  const slow = setTimeout(() => {
    if (waiting()) show({ kind: 'searching', query, term: query, version, total: 0, results: [], passage: null });
  }, SEARCHING_DELAY);
  let found;
  try {
    found = await bibleSearch.search(query, { books: state.searchBooks, version, limit });
  } finally {
    clearTimeout(slow);
  }
  if (!waiting()) return;
  if (found.kind === 'reference') {
    const { book, chapter, firstVerse, lastVerse } = found.place;
    // Trecho que continua no capítulo seguinte (lastVerse passa do fim): a referência mostra só onde ele começa.
    const verses = firstVerse === null ? '' : `:${firstVerse}${lastVerse > firstVerse && lastVerse < 999 ? `-${lastVerse}` : ''}`;
    await runSearch(`${getBookName(book)} ${chapter}${verses}`, searchRequestVersion, found.place);
    return;
  }
  show(found);
  announce(searchMessages(found).summary);
  if (found.later) waitForBetter(found);
}

/**
 * A Almeida de 1911 demorou a chegar (primeira busca, internet lenta): troca a lista quando ela chegar, se a pessoa ainda não
 * começou a mexer nela.
 * @param {import('./bible-search.mjs').SearchFound} found O que está na tela.
 * @returns {Promise<void>}
 */
async function waitForBetter(found) {
  const place = window.scrollY;
  const better = await found.later;
  found.later = null;
  if (state.globalSearch !== found) return;
  const touched = Math.abs(window.scrollY - place) > 8 || elements.verseList.contains(document.activeElement);
  if (!better || touched) {
    // A lista fica como está, sem redesenhar debaixo do dedo; sai só o "Ainda estou procurando".
    elements.searchSummaryText.textContent = searchMessages(found).summary;
    return;
  }
  state.globalSearch = better;
  renderChapter();
  announce(searchMessages(better).summary);
}

/**
 * Leva a pessoa até o resultado da busca e o deixa no alto da tela. O campo de busca fica no alto
 * da página e o resultado (lista de versículos ou capítulo aberto) aparece no leitor, mais abaixo;
 * sem isto, no celular, ele ficava fora da tela e parecia que a busca não tinha feito nada.
 * O resultado começa logo abaixo do que fica preso no alto (no celular, a faixa verde; em todas as
 * telas, o título "Resultados da busca" ou o do capítulo). A barra de livro e capítulo e as
 * ferramentas de IA ficam acima, fora da tela, a uma rolagem de distância.
 * O foco vai para o título: fecha o teclado do celular e o leitor de tela anuncia onde a pessoa chegou.
 * @param {{scroll: boolean}} options scroll: rola até o resultado (false quando a tela já foi
 *   centralizada no versículo buscado).
 * @returns {void}
 */
function showSearchResult({ scroll }) {
  if (scroll) {
    // Busca por palavra: o quadro "Busca na Bíblia: …", com os versículos logo abaixo.
    // Referência de capítulo ("Salmos 23"): o primeiro versículo.
    const target = state.globalSearch ? elements.searchSummary : elements.verseList;
    scrollBelowStickyHeader(target);
  }
  elements.chapterTitle.focus?.({ preventScroll: true });
}

/**
 * Rola a página até o elemento ficar logo abaixo das partes presas no alto: no celular, a faixa
 * verde (menu); em todas as telas, o título do capítulo. As alturas são medidas na hora, porque o
 * título acabou de mudar (de "Gênesis 1" para "Resultados da busca", por exemplo).
 * @param {HTMLElement} target Elemento que vai para o alto.
 * @returns {void}
 */
function scrollBelowStickyHeader(target) {
  if (typeof target?.getBoundingClientRect !== 'function' || typeof window.scrollTo !== 'function') return;
  const phone = window.matchMedia?.('(max-width: 720px)').matches ?? false;
  const menu = phone ? document.querySelector('.sidebar')?.getBoundingClientRect().height ?? 0 : 0;
  const heading = document.querySelector('.chapter-heading')?.getBoundingClientRect().height ?? 0;
  const top = target.getBoundingClientRect().top + window.scrollY - menu - heading - 12;
  window.scrollTo({ top: Math.max(0, top), behavior: 'auto' });
}

/**
 * Acrescenta uma página de até 50 itens, sem aumentar o DOM de uma só vez.
 * @returns {void}
 */
function loadMoreSearchResults() {
  const found = state.globalSearch;
  if (!found?.more || found.results.length >= found.total) {
    return;
  }
  found.results.push(...found.more(found.results.length));
  renderGlobalSearchResults();
}

/**
 * Troca os versículos parecidos pelos escolhidos para o assunto oferecido no quadro da busca.
 * @param {{move?: boolean}} [options] move: leva a tela até o começo da lista.
 * @returns {void}
 */
function openOfferedSubject({ move = true } = {}) {
  const chosen = bibleSearch.openSubject(state.globalSearch, state.searchBooks);
  if (!chosen) return;
  state.globalSearch = chosen;
  renderChapter();
  if (move) showSearchResult({ scroll: true });
  announce(searchMessages(chosen).summary);
}

/**
 * Lê a ofensiva salva neste navegador; dado ausente ou inválido vira uma ofensiva nova.
 * @returns {ReturnType<typeof normalizeStreak>} Estado da ofensiva.
 */
function readStreak() {
  try {
    return normalizeStreak(JSON.parse(localStorage.getItem(STREAK_STORAGE_KEY) || 'null'));
  } catch (error) {
    console.warn('[streak] Ofensiva salva ignorada.', error);
    return normalizeStreak(null);
  }
}

/**
 * Grava a ofensiva. Se o navegador não deixar, ela continua valendo só nesta visita.
 * @returns {void}
 */
function saveStreak() {
  try {
    localStorage.setItem(STREAK_STORAGE_KEY, JSON.stringify(state.streak));
  } catch (error) {
    console.warn('[streak] Não foi possível salvar a ofensiva.', error);
  }
}

/**
 * Confere a ofensiva no dia de hoje: aplica congelamentos nos dias sem leitura e redesenha.
 * @param {{announce?: boolean}} [options] announce: avisa quando um congelamento foi usado.
 * @returns {void}
 */
function refreshStreak({ announce = false } = {}) {
  const today = dateKey(new Date());
  state.streak ??= readStreak();
  const settled = settleStreak(state.streak, today);
  state.streak = settled.state;
  state.streakDay = today;
  saveStreak();
  renderStreak();
  if (announce && settled.frozenDays.length > 0) {
    const days = settled.frozenDays.length;
    showStreakToast(days === 1
      ? '❄️ Um congelamento protegeu sua ofensiva ontem. Que bom ter você aqui!'
      : `❄️ Seus congelamentos protegeram ${days} dias. Que bom ter você de volta!`);
  }
}

/**
 * Conta a leitura de hoje na ofensiva (contar de novo no mesmo dia não faz nada).
 * @param {{quiet?: boolean}} [options] quiet: sem o aviso embaixo (o momento de hoje já mostra os dias).
 * @returns {void}
 */
function registerStreakReading({ quiet = false } = {}) {
  refreshStreak();
  const result = registerReading(state.streak, state.streakDay);
  if (!result.counted) {
    return;
  }
  state.streak = result.state;
  saveStreak();
  renderStreak();
  // O congelamento ganho é sempre avisado: a tela do momento não fala dele.
  if (quiet && !result.earnedFreeze) return;
  const { current } = summarizeStreak(state.streak, state.streakDay);
  const days = `${current} ${current === 1 ? 'dia' : 'dias'}`;
  if (result.earnedFreeze) {
    showStreakToast(`🔥 ${days} seguidos! Você ganhou um congelamento ❄️`);
  } else if (current === 1) {
    showStreakToast('🔥 Ofensiva iniciada! Leitura de hoje registrada.');
  } else {
    showStreakToast(`🔥 Leitura de hoje registrada: ${days} seguidos.`);
  }
}

/**
 * Frase de incentivo da janela, sempre sem cobrança.
 * @param {ReturnType<typeof summarizeStreak>} summary Resumo da ofensiva.
 * @returns {string} Mensagem.
 */
function streakMessage(summary) {
  if (summary.readToday) {
    return 'Leitura de hoje feita. Até amanhã!';
  }
  if (summary.current > 0) {
    return summary.freezes > 0
      ? 'Ainda dá tempo hoje: o seu momento ou um capítulo já mantém a ofensiva. E, se não der, um congelamento cobre o dia.'
      : 'Ainda dá tempo hoje: o seu momento ou um capítulo já mantém a ofensiva.';
  }
  if (summary.best > 0) {
    return 'Recomeçar faz parte. Faça o seu momento ou leia um capítulo hoje, e a ofensiva volta a contar.';
  }
  return 'Faça o seu momento de hoje, leia um capítulo até o fim ou conclua um dia do plano para começar sua ofensiva.';
}

/**
 * Última semana da ofensiva: um item de lista por dia (janela da ofensiva e fim do momento).
 * Os ícones (chama e floco) vêm do CSS pelas classes.
 * @param {ReturnType<typeof summarizeStreak>} summary Resumo da ofensiva.
 * @returns {HTMLLIElement[]} Dias.
 */
function createStreakWeek(summary) {
  const statusText = { read: 'leitura feita', frozen: 'protegido por congelamento', today: 'ainda sem leitura', none: 'sem leitura' };
  return summary.week.map((item) => {
    const day = document.createElement('li');
    day.className = `streak-day is-${item.status}${item.isToday ? ' is-current' : ''}`;
    day.setAttribute('aria-label', `${item.name}${item.isToday ? ' (hoje)' : ''}: ${statusText[item.status]}`);
    const mark = document.createElement('span');
    mark.className = 'streak-day-mark';
    mark.setAttribute('aria-hidden', 'true');
    const initial = document.createElement('span');
    initial.className = 'streak-day-initial';
    initial.setAttribute('aria-hidden', 'true');
    initial.textContent = item.initial;
    day.append(mark, initial);
    return day;
  });
}

/**
 * Desenha o contador da tela inicial e o conteúdo da janela da ofensiva.
 * Os ícones (chama e floco) vêm do CSS pelas classes, sem montar SVG aqui.
 * @returns {void}
 */
function renderStreak() {
  const summary = summarizeStreak(state.streak, state.streakDay);
  const { current, readToday, best, freezes } = summary;
  const unit = current === 1 ? 'dia' : 'dias';

  // Contador da tela inicial: chama acesa (leu hoje), à espera (sequência viva) ou apagada (zerada).
  elements.streakCount.textContent = String(current);
  elements.streakUnit.textContent = unit;
  elements.streakButton.classList.toggle('is-read-today', readToday);
  elements.streakButton.classList.toggle('is-pending', !readToday && current > 0);
  elements.streakButton.classList.toggle('is-empty', !readToday && current === 0);
  elements.streakButton.setAttribute('aria-label', `Ofensiva de leitura: ${current} ${unit}${readToday ? ', leitura de hoje feita' : ''}. Ver detalhes`);

  // Janela de detalhes.
  elements.streakDialogCount.textContent = String(current);
  elements.streakDialogUnit.textContent = current === 1 ? 'dia seguido' : 'dias seguidos';
  elements.streakMessage.textContent = streakMessage(summary);

  elements.streakWeek.replaceChildren(...createStreakWeek(summary));

  // Congelamentos: um floco por vaga (cheio = guardado).
  elements.streakFreezeSlots.replaceChildren(...Array.from({ length: MAX_FREEZES }, (_, index) => {
    const slot = document.createElement('span');
    slot.className = `streak-freeze-slot${index < freezes ? ' is-filled' : ''}`;
    return slot;
  }));
  elements.streakFreezeCount.textContent = freezes === 0
    ? 'Nenhum congelamento guardado'
    : `${freezes} ${freezes === 1 ? 'congelamento guardado' : 'congelamentos guardados'}`;
  const next = summary.daysToNextFreeze;
  elements.streakFreezeText.textContent = 'Se um dia passar sem leitura, um congelamento protege sua ofensiva sozinho. '
    + (next === null
      ? `Você já tem o máximo (${MAX_FREEZES}).`
      // Concordância: "Falta 1 dia" / "Faltam 3 dias".
      : `${next === 1 ? 'Falta 1 dia' : `Faltam ${next} dias`} de leitura para ganhar outro.`);
  elements.streakBest.textContent = best > 0 ? `Sua melhor marca: ${best} ${best === 1 ? 'dia' : 'dias'} seguidos.` : '';
  elements.streakBest.hidden = best === 0;
}

/**
 * Mostra um aviso curto na parte de baixo da tela, que some sozinho.
 * @param {string} message Texto do aviso.
 * @returns {void}
 */
function showStreakToast(message) {
  elements.streakToast.textContent = message;
  elements.streakToast.hidden = false;
  elements.streakToast.classList.toggle('is-visible', true);
  window.clearTimeout(state.streakToastTimer);
  state.streakToastTimer = window.setTimeout(() => {
    elements.streakToast.classList.toggle('is-visible', false);
    elements.streakToast.hidden = true;
  }, 4500);
}

/**
 * Marca o início da leitura de um capítulo recém-aberto.
 * @returns {void}
 */
function startChapterReading() {
  state.chapterReading = { key: `${state.currentBookId}.${state.currentChapter}`, startedAt: Date.now() };
  maybeCountChapterReading();
}

/**
 * Conta a leitura quando o fim do capítulo está na tela e o capítulo está aberto há pelo menos 15 s.
 * Fora disso (busca, página escondida, capítulo vazio), não conta. Conta uma vez por capítulo aberto.
 * @returns {void}
 */
function maybeCountChapterReading() {
  window.clearTimeout(state.chapterReadTimer);
  const reading = state.chapterReading;
  if (!reading || !state.readerEndVisible || state.globalSearch || state.searchMatches
      || state.currentVerses.length === 0 || document.hidden) {
    return;
  }
  const remaining = MIN_CHAPTER_READ_MS - (Date.now() - reading.startedAt);
  if (remaining > 0) {
    // Confere de novo quando completar o tempo (e só conta se o fim ainda estiver na tela).
    state.chapterReadTimer = window.setTimeout(maybeCountChapterReading, remaining + 50);
    return;
  }
  state.chapterReading = null;
  completeChapterReading(reading.key);
}

/**
 * Capítulo terminado (lido até o fim na tela ou ouvido até o fim): entra no registro de capítulos lidos,
 * ganha o ✓ no seletor, conta para o plano e para a ofensiva e, se fechou um livro, avisa.
 * @param {string} key Capítulo ("LIVRO.capítulo").
 * @returns {void}
 */
function completeChapterReading(key) {
  // Registra o capítulo terminado (também quando é releitura).
  const [bookId, chapter] = key.split('.');
  const bookChapters = (state.chaptersByBook.get(bookId) ?? []).map((item) => item.chapter);
  const bookWasComplete = isBookComplete(getReadingLog(), bookId, bookChapters);
  const marked = markChapterRead(getReadingLog(), bookId, Number(chapter), dateKey(new Date()));
  state.readingLog = marked.log;
  saveReadingLog();
  markChapterOption(bookId, Number(chapter));
  // Primeiro capítulo lido: é a hora de oferecer a notificação diária.
  renderNotify();
  // Leitura do plano (também vale para capítulo já lido antes).
  onPlanChapterRead(bookId, Number(chapter));
  // Capítulo já lido em outro dia não conta de novo para a ofensiva.
  if (marked.countsForStreak) {
    registerStreakReading();
  }
  // Último capítulo que faltava do livro: um aviso discreto (depois do aviso da ofensiva).
  if (!bookWasComplete && isBookComplete(state.readingLog, bookId, bookChapters)) {
    announceBookComplete(bookId);
  }
}

/**
 * Aviso de livro terminado, com o caminho para o mapa da leitura.
 * @param {string} bookId Livro.
 * @returns {void}
 */
function announceBookComplete(bookId) {
  const message = `📖 Você terminou de ler ${getBookName(bookId)}! Veja no Mapa da leitura.`;
  // Se o aviso da ofensiva acabou de aparecer, este vem logo depois dele.
  if (elements.streakToast.hidden === false) {
    window.setTimeout(() => showStreakToast(message), 4700);
  } else {
    showStreakToast(message);
  }
}

/**
 * Registro dos capítulos lidos, lido do navegador na primeira consulta.
 * @returns {ReturnType<typeof normalizeReadingLog>} Registro.
 */
function getReadingLog() {
  if (!state.readingLog) {
    try {
      state.readingLog = normalizeReadingLog(JSON.parse(localStorage.getItem(READING_LOG_STORAGE_KEY) || 'null'));
    } catch (error) {
      console.warn('[reading-log] Registro de capítulos ignorado.', error);
      state.readingLog = normalizeReadingLog(null);
    }
  }
  return state.readingLog;
}

/**
 * Grava o registro de capítulos lidos. Se o navegador não deixar, vale só nesta visita.
 * @returns {void}
 */
function saveReadingLog() {
  try {
    localStorage.setItem(READING_LOG_STORAGE_KEY, JSON.stringify(state.readingLog));
  } catch (error) {
    console.warn('[reading-log] Não foi possível salvar os capítulos lidos.', error);
  }
}

/**
 * Indica se o capítulo já foi terminado alguma vez.
 * @param {string} bookId Livro.
 * @param {number|string} chapter Capítulo.
 * @returns {boolean} true se já foi lido.
 */
function isChapterRead(bookId, chapter) {
  return Boolean(getChapterRecord(getReadingLog(), bookId, chapter));
}

/**
 * Põe o ✓ no seletor assim que o capítulo aberto é terminado.
 * @param {string} bookId Livro.
 * @param {number} chapter Capítulo.
 * @returns {void}
 */
function markChapterOption(bookId, chapter) {
  if (bookId !== state.currentBookId) {
    return;
  }
  for (const option of elements.chapterSelect.options ?? []) {
    if (Number(option.value) === chapter) {
      option.textContent = `${chapter} ✓`;
    }
  }
}

/**
 * Mostra ou esconde o aviso "você já leu este capítulo", com a situação da ofensiva de hoje.
 * A animação de entrada só toca quando muda o capítulo, não a cada redesenho.
 * @returns {void}
 */
function renderReadNotice() {
  const record = state.chapterReadBefore;
  const show = Boolean(record) && !state.globalSearch && !state.searchMatches && state.currentVerses.length > 0;
  elements.readNotice.hidden = !show;
  if (!show) {
    elements.readNotice.dataset.key = '';
    return;
  }
  const key = `${state.currentBookId}.${state.currentChapter}`;
  const today = dateKey(new Date());
  const when = describeReadDay(record.last, today);
  elements.readNoticeTitle.textContent = record.days > 1
    ? `Você já leu este capítulo ${record.days} vezes; a última foi ${when}.`
    : `Você já leu este capítulo ${when}.`;
  const readToday = state.streak?.history?.[today] === 'read';
  elements.readNoticeText.textContent = record.first >= today
    ? 'Ele já contou na sua ofensiva de hoje.'
    : readToday
      ? 'Sua ofensiva de hoje já está garantida. Releia à vontade.'
      : 'Reler faz bem, mas para a ofensiva de hoje vale um capítulo que você ainda não leu.';
  if (elements.readNotice.dataset.key !== key) {
    elements.readNotice.dataset.key = key;
    // Reinicia a animação de entrada para o novo capítulo.
    elements.readNotice.classList.toggle('is-entering', false);
    void elements.readNotice.offsetWidth;
    elements.readNotice.classList.toggle('is-entering', true);
    suggestNextUnreadChapter(key);
  }
}

/**
 * Procura o próximo capítulo ainda não lido e mostra o botão para ir até ele.
 * Usa a lista de capítulos do corpus local (todos os livros); sem ele, procura só no livro atual.
 * @param {string} key Capítulo do aviso ("LIVRO.capítulo"), para ignorar resposta atrasada.
 * @returns {Promise<void>}
 */
async function suggestNextUnreadChapter(key) {
  const version = ++state.readNoticeVersion;
  state.readNoticeTarget = null;
  elements.readNoticeNext.hidden = true;
  let books;
  try {
    const corpus = await getLocalCorpus();
    const chaptersById = new Map(corpus.map((book) => [book.id, book.chapters.map((item) => item.chapter)]));
    // Mesma ordem e mesmos livros do leitor; sem a lista da API, usa a ordem do corpus.
    const order = state.books.length > 0 ? state.books.map((book) => book.id) : [...chaptersById.keys()];
    books = order.filter((id) => chaptersById.has(id)).map((id) => ({ id, chapters: chaptersById.get(id) }));
  } catch {
    const chapters = state.chaptersByBook.get(state.currentBookId) ?? [];
    books = [{ id: state.currentBookId, chapters: chapters.map((item) => item.chapter) }];
  }
  // O aviso mudou (ou sumiu) enquanto procurava.
  if (version !== state.readNoticeVersion || elements.readNotice.dataset.key !== key) {
    return;
  }
  const target = findNextUnreadChapter(getReadingLog(), books, state.currentBookId, state.currentChapter);
  if (!target) {
    return;
  }
  const name = `${getBookName(target.bookId)} ${target.chapter}`;
  state.readNoticeTarget = target;
  elements.readNoticeNext.textContent = `Ler ${name} →`;
  elements.readNoticeNext.setAttribute('aria-label', `Ir para ${name}, que você ainda não leu`);
  elements.readNoticeNext.hidden = false;
}

/**
 * Liga a ofensiva: confere o dia, avisa se um congelamento foi usado e observa o fim do capítulo.
 * @returns {void}
 */
function initializeStreak() {
  refreshStreak({ announce: true });
  // O fim do capítulo é a barra de navegação de baixo do leitor.
  if (typeof globalThis.IntersectionObserver === 'function') {
    const observer = new globalThis.IntersectionObserver((entries) => {
      state.readerEndVisible = entries.some((entry) => entry.isIntersecting);
      maybeCountChapterReading();
    }, { threshold: 0.6 });
    observer.observe(elements.readerBottomNav);
  }
}

/**
 * Aplica o tamanho do texto de leitura (variável --reading-scale do CSS) e atualiza o painel "Aa".
 * Botões no limite ficam com aria-disabled (e não disabled) para o foco do teclado não se perder.
 * @param {number} value Tamanho em porcentagem.
 * @param {{save?: boolean}} [options] save: guarda a escolha neste navegador.
 * @returns {void}
 */
function applyTextSize(value, { save = false } = {}) {
  const size = describeTextSize(value);
  state.textSize = size.value;
  document.documentElement.style.setProperty('--reading-scale', size.scale);
  elements.textSizeLabel.textContent = size.label;
  elements.textSizeDecrease.setAttribute('aria-disabled', String(size.isSmallest));
  elements.textSizeIncrease.setAttribute('aria-disabled', String(size.isLargest));
  elements.textSizeReset.hidden = size.isDefault;
  // Um ponto por nível; acesos até o nível atual.
  elements.textSizeDots.replaceChildren(...TEXT_SIZES.map((_, index) => {
    const dot = document.createElement('span');
    dot.className = `text-size-dot${index <= size.index ? ' is-on' : ''}`;
    return dot;
  }));
  if (save) {
    try {
      localStorage.setItem(TEXT_SIZE_STORAGE_KEY, String(size.value));
    } catch (error) {
      // Sem armazenamento, o tamanho vale só nesta visita.
      console.warn('[text-size] Não foi possível salvar o tamanho do texto.', error);
    }
  }
}

/**
 * Muda o tamanho sem a pessoa perder o lugar: o versículo que está na altura de leitura
 * (30% da tela) continua no mesmo ponto depois que o texto cresce ou diminui.
 * @param {() => void} change Mudança de tamanho a aplicar.
 * @returns {void}
 */
function keepReadingPosition(change) {
  const anchor = findReadingAnchor();
  change();
  restoreReadingAnchor(anchor);
}

/**
 * Versículo que está na altura de leitura (30% da tela) e onde ele está agora.
 * @returns {{element: HTMLElement, id: string, top: number}|null} Âncora, ou null sem versículos na tela.
 */
function findReadingAnchor() {
  const readingLine = window.innerHeight * 0.3;
  // Linhas do modo texto e começos de versículo do modo conversa.
  for (const row of document.querySelectorAll('.verse-row, .chat-piece[id]')) {
    // Linhas de telas escondidas têm tamanho zero e são ignoradas.
    if (row.getBoundingClientRect().bottom > readingLine) {
      return { element: row, id: row.id, top: row.getBoundingClientRect().top };
    }
  }
  return null;
}

/**
 * Rola a tela para o versículo da âncora voltar ao mesmo ponto (depois de o texto mudar).
 * @param {{element: HTMLElement, id: string, top: number}|null} anchor Saída de findReadingAnchor.
 * @returns {void}
 */
function restoreReadingAnchor(anchor) {
  if (!anchor) return;
  // Ao trocar entre texto e conversa (ou de versão) o versículo é desenhado de novo: acha o novo pelo mesmo id.
  const after = anchor.element.isConnected ? anchor.element : (anchor.id ? elements.verseList.querySelector(`[id="${anchor.id}"]`) : null);
  if (after) {
    // "instant": a rolagem suave do app (scroll-behavior) atrasaria o ajuste e o versículo escorregaria.
    window.scrollBy({ top: after.getBoundingClientRect().top - anchor.top, behavior: 'instant' });
  }
}

/**
 * Sobe ou desce um nível do tamanho do texto (nada acontece no limite).
 * @param {1|-1} direction Direção.
 * @returns {void}
 */
function changeTextSize(direction) {
  const next = stepTextSize(state.textSize, direction);
  if (next !== state.textSize) {
    keepReadingPosition(() => applyTextSize(next, { save: true }));
  }
}

/**
 * Abre ou fecha o painel do tamanho do texto.
 * @param {boolean} open true para abrir.
 * @returns {void}
 */
function setTextSizePanel(open) {
  elements.textSizePanel.hidden = !open;
  elements.textSizeToggle.setAttribute('aria-expanded', String(open));
  if (open) {
    // No celular, o painel pode passar da tela (ou ficar atrás do campo de perguntas, preso embaixo):
    // a página rola o mínimo para ele aparecer inteiro (as margens estão no CSS, scroll-margin).
    const reveal = () => elements.textSizePanel.scrollIntoView?.({ block: 'nearest' });
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(reveal);
    else reveal();
  }
}

/**
 * Liga o botão "Aa": aplica o tamanho salvo (o primeiro já veio do src/theme-boot.js)
 * e registra os eventos do painel.
 * @returns {void}
 */
function initializeTextSize() {
  let saved = null;
  try {
    saved = localStorage.getItem(TEXT_SIZE_STORAGE_KEY);
  } catch {
    saved = null;
  }
  applyTextSize(resolveTextSize(saved));

  elements.textSizeToggle.addEventListener('click', () => setTextSizePanel(elements.textSizePanel.hidden));
  elements.textSizeDecrease.addEventListener('click', () => changeTextSize(-1));
  elements.textSizeIncrease.addEventListener('click', () => changeTextSize(1));
  elements.textSizeReset.addEventListener('click', () => {
    keepReadingPosition(() => applyTextSize(DEFAULT_TEXT_SIZE, { save: true }));
    // O botão some ao voltar ao normal: o foco vai para "A+".
    elements.textSizeIncrease.focus();
  });
  // Tocar fora do painel fecha.
  document.addEventListener('click', (event) => {
    if (!elements.textSizePanel.hidden && !elements.textSizeControl.contains(event.target)) {
      setTextSizePanel(false);
    }
  });
  // Esc fecha e devolve o foco ao botão "Aa".
  elements.textSizeControl.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !elements.textSizePanel.hidden) {
      setTextSizePanel(false);
      elements.textSizeToggle.focus();
    }
  });
  // Mantém abas abertas ao mesmo tempo com o mesmo tamanho.
  window.addEventListener('storage', (event) => {
    if (event.key === TEXT_SIZE_STORAGE_KEY || event.key === null) {
      applyTextSize(resolveTextSize(event.newValue));
    }
  });
}

/* ===================== Palavras difíceis e medidas ===================== */

/** Palavras sublinhadas de cada parágrafo de versículo (o marca-texto redesenha e elas continuam). */
const glossaryTerms = new WeakMap();

/**
 * Palavras a sublinhar num capítulo (ou null com a chave desligada).
 * @param {Array<{text: string, verse: number}>} units Versículos, ou pedaços da conversa, na ordem.
 * @returns {Array<Array<object>>|null} Palavras de cada pedaço.
 */
function glossaryLinksFor(units) {
  if (!state.glossaryEnabled || !units.length) return null;
  return selectGlossaryLinks(units, { bookId: state.currentBookId, chapter: state.currentChapter });
}

/**
 * Corta o texto em pedaços: texto comum e botões das palavras difíceis.
 * @param {string} text Texto (versículo ou pedaço da conversa).
 * @param {Array<object>} matches Palavras achadas nesse texto (findGlossaryTerms).
 * @param {{bookId: string, chapter: number, number: number, text: string}} verse Versículo inteiro.
 * @returns {Array<string|HTMLElement>} Pedaços para replaceChildren.
 */
function glossaryPieces(text, matches, verse) {
  const pieces = [];
  let cursor = 0;
  for (const match of matches) {
    if (match.start < cursor) continue;
    if (match.start > cursor) pieces.push(text.slice(cursor, match.start));
    pieces.push(createGlossaryTerm(match, verse));
    cursor = match.end;
  }
  if (cursor < text.length) pieces.push(text.slice(cursor));
  return pieces;
}

/**
 * Dica curta da palavra (aparece ao parar o mouse em cima, no computador).
 * @param {object} match Palavra achada.
 * @param {string} bookId Livro do versículo.
 * @returns {string} Dica.
 */
function glossaryHint(match, bookId) {
  const entry = match.entry;
  const short = match.detail
    ?? glossaryEquivalences(entry, bookId)[0]?.texto
    ?? entry.resumo.split(/(?<=[.!?])\s/)[0];
  return `${entry.termo}: ${short}`;
}

/**
 * Botão de uma palavra difícil dentro do texto: sublinhado leve; o toque abre a explicação.
 * É um <span role="button"> (e não <button>) para o texto continuar fácil de selecionar e copiar.
 * @param {object} match Palavra achada.
 * @param {{bookId: string, chapter: number, number: number, text: string}} verse Versículo inteiro.
 * @returns {HTMLElement} Botão.
 */
function createGlossaryTerm(match, verse) {
  const term = document.createElement('span');
  term.className = 'glossary-term';
  term.textContent = match.text;
  term.dataset.glossary = match.entry.id;
  term.setAttribute('role', 'button');
  term.setAttribute('tabindex', '0');
  term.setAttribute('aria-haspopup', 'dialog');
  term.title = glossaryHint(match, verse.bookId);
  const open = (event) => {
    // O toque na palavra não abre as ações do versículo (modo simples) nem a barra da conversa.
    event.stopPropagation();
    event.preventDefault();
    openGlossaryEntry(match.entry.id, { verse, tapped: match.text, opener: term });
  };
  term.addEventListener('click', (event) => {
    // Quem está selecionando um trecho para copiar não quer abrir a explicação.
    if (String(window.getSelection?.() ?? '').trim()) {
      event.stopPropagation();
      return;
    }
    open(event);
  });
  term.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') open(event);
  });
  return term;
}

/**
 * Mostra a escolha na chave do painel "Aa".
 * @param {boolean} enabled Ligada?
 * @returns {void}
 */
function applyGlossaryEnabled(enabled) {
  state.glossaryEnabled = enabled;
  elements.glossarySwitch.setAttribute('aria-checked', String(enabled));
  elements.glossaryState.textContent = enabled ? 'Ligado' : 'Desligado';
}

/**
 * Liga ou desliga as palavras sublinhadas, guarda a escolha e redesenha o capítulo no mesmo lugar.
 * @param {boolean} enabled Ligada?
 * @param {{save?: boolean}} [options] save: guarda neste navegador (false quando veio de outra aba).
 * @returns {void}
 */
function setGlossaryEnabled(enabled, { save = true } = {}) {
  if (enabled === state.glossaryEnabled) return;
  if (save) {
    try {
      localStorage.setItem(GLOSSARY_STORAGE_KEY, glossaryValue(enabled));
    } catch (error) {
      // Sem armazenamento, a escolha vale só nesta visita.
      console.warn('[palavras] Não foi possível salvar a escolha.', error);
    }
  }
  keepReadingPosition(() => {
    applyGlossaryEnabled(enabled);
    if (state.currentVerses.length > 0 || state.globalSearch) renderChapter();
  });
  announce(enabled
    ? 'Palavras difíceis ligadas. Toque numa palavra sublinhada para ver o que ela quer dizer.'
    : 'Palavras difíceis desligadas.');
}

/**
 * Abre a explicação de uma palavra (pelo toque no texto, pela lista ou por "Veja também").
 * @param {string} id Verbete.
 * @param {{verse?: object|null, tapped?: string, opener?: Element|null, push?: boolean}} [options]
 *   verse: versículo onde a palavra foi tocada (para "Neste versículo"); tapped: a palavra como está
 *   no texto; opener: quem abriu (o foco volta para ele); push: abre por cima da tela atual da janela.
 * @returns {void}
 */
function openGlossaryEntry(id, { verse = null, tapped = '', opener = null, push = false } = {}) {
  if (!findGlossaryEntry(id)) return;
  const view = { type: 'entry', id, verse, tapped };
  if (push && elements.glossaryDialog.open) {
    state.glossary.stack.push(view);
  } else {
    state.glossary.stack = [view];
    state.glossary.opener = opener ?? document.activeElement;
  }
  showGlossaryDialog();
}

/**
 * Abre a lista de todas as palavras (pelo painel "Aa" ou pela explicação).
 * @param {{push?: boolean}} [options] push: abre por cima da explicação (o "Voltar" volta para ela).
 * @returns {void}
 */
function openGlossaryList({ push = false } = {}) {
  const view = { type: 'list' };
  if (push && elements.glossaryDialog.open) {
    state.glossary.stack.push(view);
  } else {
    state.glossary.stack = [view];
    state.glossary.opener = document.activeElement;
    // Aberta pelo painel "Aa": o painel fecha, a janela fica por cima.
    setTextSizePanel(false);
  }
  showGlossaryDialog();
}

/**
 * Desenha a tela do topo da janela, abre a janela (se fechada) e põe o foco no título.
 * @returns {void}
 */
function showGlossaryDialog() {
  renderGlossaryView();
  if (!elements.glossaryDialog.open) elements.glossaryDialog.showModal();
  elements.glossaryDialog.scrollTop = 0;
  elements.glossaryTitle.focus({ preventScroll: true });
}

/**
 * Volta uma tela na janela (da explicação para a lista, de uma palavra para a anterior).
 * @returns {void}
 */
function goBackInGlossary() {
  if (state.glossary.stack.length < 2) return;
  state.glossary.stack.pop();
  showGlossaryDialog();
}

/**
 * Mostra a tela do topo: explicação de uma palavra ou a lista.
 * @returns {void}
 */
function renderGlossaryView() {
  const view = state.glossary.stack.at(-1);
  if (!view) return;
  elements.glossaryBack.hidden = state.glossary.stack.length < 2;
  const isList = view.type === 'list';
  elements.glossaryEntry.hidden = isList;
  elements.glossaryListView.hidden = !isList;
  if (isList) {
    elements.glossaryEyebrow.textContent = 'LEITURA';
    elements.glossaryTitle.textContent = 'Palavras difíceis e medidas';
    renderGlossaryList();
  } else {
    renderGlossaryEntry(findGlossaryEntry(view.id), view);
  }
}

/**
 * Explicação de uma palavra: o que quer dizer, quanto seria hoje, a conta do versículo tocado,
 * palavras relacionadas e onde ler sobre ela.
 * @param {object} entry Verbete.
 * @param {{verse: object|null, tapped: string}} view Tela aberta.
 * @returns {void}
 */
function renderGlossaryEntry(entry, view) {
  const category = glossaryCategoryOf(entry);
  elements.glossaryEyebrow.textContent = category.rotulo.toLocaleUpperCase('pt-BR');
  elements.glossaryTitle.textContent = entry.termo;
  elements.glossarySummary.textContent = entry.resumo;

  // Quanto seria hoje (para o livro do versículo tocado, quando a palavra muda de sentido).
  const equivalences = glossaryEquivalences(entry, view.verse?.bookId ?? null);
  elements.glossaryMeasureLines.replaceChildren(...equivalences.map((line) => {
    const paragraph = document.createElement('p');
    if (line.rotulo) {
      const label = document.createElement('strong');
      label.textContent = `${line.rotulo}: `;
      paragraph.append(label);
    }
    paragraph.append(line.texto);
    return paragraph;
  }));
  elements.glossaryMeasure.hidden = equivalences.length === 0;
  elements.glossaryApprox.hidden = !['comprimento', 'volume', 'dinheiro'].includes(entry.categoria);

  // Neste versículo: as contas de todas as vezes que a palavra aparece nele.
  const verse = view.verse;
  const details = verse
    ? glossaryVerseDetails(entry.id, verse.text, { bookId: verse.bookId, chapter: verse.chapter, verse: verse.number })
    : [];
  elements.glossaryVerse.hidden = details.length === 0;
  if (details.length) {
    elements.glossaryVerseTitle.textContent = `Em ${getBookName(verse.bookId)} ${verse.chapter}:${verse.number}`;
    elements.glossaryVerseList.replaceChildren(...details.map((detail) => {
      const item = document.createElement('li');
      item.textContent = detail;
      return item;
    }));
  }

  elements.glossaryNote.hidden = !entry.nota;
  elements.glossaryNote.textContent = entry.nota ?? '';

  const related = (entry.veja ?? []).map(findGlossaryEntry).filter(Boolean);
  elements.glossaryRelated.hidden = related.length === 0;
  elements.glossaryRelatedList.replaceChildren(...related.map((item) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'glossary-chip';
    button.dataset.glossaryId = item.id;
    button.textContent = item.termo;
    return button;
  }));

  // Onde ler: o versículo de referência, se não for o que a pessoa já está lendo.
  const ref = parseGlossaryRef(entry.ler);
  const sameVerse = ref && verse && ref.bookId === verse.bookId && ref.chapter === verse.chapter && ref.verse === verse.number;
  const known = ref && state.books.some((book) => book.id === ref.bookId);
  elements.glossaryRead.hidden = !ref || !known || Boolean(sameVerse);
  elements.glossaryRead.textContent = ref ? `Ler ${getBookName(ref.bookId)} ${ref.chapter}:${ref.verse}` : '';

  // "Ver todas" só quando a lista não está atrás (lá, o "Voltar" já leva a ela).
  elements.glossaryAll.hidden = state.glossary.stack.some((item) => item.type === 'list');
}

/**
 * Botões dos grupos da lista ("Todas", "Comprimento"...). Criados uma vez; depois só muda o marcado.
 * @returns {void}
 */
function renderGlossaryFilters() {
  if (!elements.glossaryFilters.children.length) {
    for (const category of [{ id: '', nome: 'Todas' }, ...GLOSSARY_CATEGORIES]) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'glossary-filter';
      button.dataset.category = category.id;
      button.textContent = category.nome;
      elements.glossaryFilters.append(button);
    }
  }
  for (const button of elements.glossaryFilters.querySelectorAll('.glossary-filter')) {
    button.setAttribute('aria-pressed', String((button.dataset.category || null) === state.glossary.category));
  }
}

/**
 * Linha de uma palavra na lista: o nome e uma dica curta (a medida de hoje ou a primeira frase).
 * @param {object} entry Verbete.
 * @returns {HTMLLIElement} Item.
 */
function createGlossaryItem(entry) {
  const item = document.createElement('li');
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'glossary-item';
  button.dataset.glossaryId = entry.id;
  const name = document.createElement('span');
  name.className = 'glossary-item-name';
  name.textContent = entry.termo;
  const hint = document.createElement('span');
  hint.className = 'glossary-item-hint';
  hint.textContent = glossaryEquivalences(entry)[0]?.texto ?? entry.resumo.split(/(?<=[.!?])\s/)[0];
  button.append(name, hint);
  item.append(button);
  return item;
}

/**
 * Lista das palavras: do grupo escolhido e que combinam com a procura. Sem procura e sem grupo,
 * aparece separada por grupos, com um título para cada.
 * @returns {void}
 */
function renderGlossaryList() {
  renderGlossaryFilters();
  if (elements.glossaryQuery.value !== state.glossary.query) elements.glossaryQuery.value = state.glossary.query;
  const query = state.glossary.query.trim();
  const entries = searchGlossary(query, state.glossary.category);
  const count = entries.length;
  elements.glossaryCount.textContent = count === 0
    ? `Nenhuma palavra encontrada${query ? ` para “${query}”` : ''}.`
    : `${count} ${count === 1 ? 'palavra' : 'palavras'}${query ? ` para “${query}”` : ''}`;

  const groups = query || state.glossary.category
    ? [{ title: null, entries }]
    : GLOSSARY_CATEGORIES
      .map((category) => ({ title: category.nome, entries: entries.filter((entry) => entry.categoria === category.id) }))
      .filter((group) => group.entries.length);
  elements.glossaryList.replaceChildren(...groups.map((group) => {
    const section = document.createElement('section');
    section.className = 'glossary-group';
    const list = document.createElement('ul');
    list.className = 'glossary-items';
    if (group.title) {
      const heading = document.createElement('h3');
      heading.className = 'glossary-group-title';
      heading.textContent = group.title;
      section.append(heading);
      list.setAttribute('aria-label', group.title);
    }
    list.append(...group.entries.map(createGlossaryItem));
    section.append(list);
    return section;
  }));
}

/**
 * Abre o versículo de referência da palavra.
 * @returns {Promise<void>}
 */
async function readGlossaryPassage() {
  const view = state.glossary.stack.at(-1);
  const ref = parseGlossaryRef(findGlossaryEntry(view?.id)?.ler);
  if (!ref) return;
  state.glossary.opener = null;
  elements.glossaryDialog.close();
  await openVerse(ref.bookId, ref.chapter, ref.verse);
}

/**
 * Procura a palavra na Bíblia (na versão escolhida), pela busca do leitor. Tenta as formas da palavra,
 * começando pela tocada, até achar uma que exista nesta versão ("côvado", "covado"...).
 * @returns {void}
 */
function searchGlossaryWord() {
  const view = state.glossary.stack.at(-1);
  const entry = findGlossaryEntry(view?.id);
  if (!entry) return;
  const words = glossarySearchWords(entry, view.tapped, wordForms);
  const word = state.searchBooks.length
    ? words.find((candidate) => searchBible(state.searchBooks, candidate, { limit: 1 }).total > 0) ?? words[0]
    : words[0];
  state.glossary.opener = null;
  elements.glossaryDialog.close();
  activateView('reader');
  elements.searchInput.value = word;
  if (typeof elements.searchForm.requestSubmit === 'function') {
    elements.searchForm.requestSubmit();
  } else {
    elements.searchForm.dispatchEvent(new Event('submit', { cancelable: true }));
  }
}

/**
 * Liga a chave e o botão do painel "Aa", a janela das palavras e a troca feita em outra aba.
 * @returns {void}
 */
function initializeGlossary() {
  let saved = null;
  try {
    saved = localStorage.getItem(GLOSSARY_STORAGE_KEY);
  } catch {
    saved = null;
  }
  applyGlossaryEnabled(resolveGlossaryEnabled(saved));
  elements.glossarySwitch.addEventListener('click', () => setGlossaryEnabled(!state.glossaryEnabled));
  elements.glossaryOpen.addEventListener('click', () => openGlossaryList());
  elements.closeGlossary.addEventListener('click', () => elements.glossaryDialog.close());
  elements.glossaryBack.addEventListener('click', goBackInGlossary);
  elements.glossaryAll.addEventListener('click', () => openGlossaryList({ push: true }));
  elements.glossaryRead.addEventListener('click', readGlossaryPassage);
  elements.glossarySearch.addEventListener('click', searchGlossaryWord);
  elements.glossaryQuery.addEventListener('input', () => {
    state.glossary.query = elements.glossaryQuery.value;
    renderGlossaryList();
  });
  // Enter na procura: fecha o teclado do celular e leva à primeira palavra da lista.
  elements.glossaryQuery.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    elements.glossaryList.querySelector('.glossary-item')?.focus();
  });
  elements.glossaryFilters.addEventListener('click', (event) => {
    const button = event.target.closest('.glossary-filter');
    if (!button) return;
    state.glossary.category = button.dataset.category || null;
    renderGlossaryList();
  });
  // Palavra da lista ou de "Veja também": abre por cima (o "Voltar" volta).
  const openFromList = (event) => {
    const button = event.target.closest('[data-glossary-id]');
    if (button) openGlossaryEntry(button.dataset.glossaryId, { push: true });
  };
  elements.glossaryList.addEventListener('click', openFromList);
  elements.glossaryRelatedList.addEventListener('click', openFromList);
  elements.glossaryDialog.addEventListener('close', () => {
    const opener = state.glossary.opener;
    state.glossary.stack = [];
    state.glossary.opener = null;
    // O foco volta para quem abriu (a palavra do texto); aberta pelo painel "Aa", volta ao "Aa".
    if (opener === elements.glossaryOpen) {
      elements.textSizeToggle.focus({ preventScroll: true });
    } else if (opener?.isConnected && typeof opener.focus === 'function') {
      opener.focus({ preventScroll: true });
    }
  });
  // Toque fora da janela (no fundo escurecido) fecha.
  elements.glossaryDialog.addEventListener('click', (event) => {
    if (event.target !== elements.glossaryDialog) return;
    const box = elements.glossaryDialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) {
      elements.glossaryDialog.close();
    }
  });
  // Outra aba ligou ou desligou: acompanha (sem gravar de novo).
  window.addEventListener('storage', (event) => {
    if (event.key !== GLOSSARY_STORAGE_KEY && event.key !== null) return;
    setGlossaryEnabled(resolveGlossaryEnabled(event.newValue), { save: false });
  });
}

/* ===================== Introdução de cada livro =====================
 * "Sobre o livro": quem escreveu, quando, para quem, o contexto, do que trata, a divisão (que leva ao
 * capítulo), versículos para guardar e como o livro se liga ao restante da Bíblia. Abre pelo botão da
 * barra do leitor, pelo cartão no alto do capítulo 1 e pela janela do livro no Mapa da leitura.
 * Os textos ficam em data/introducoes.json (baixado uma vez, guardado pelo service worker) e as regras
 * em src/book-intros.mjs. Nada aqui usa IA nem servidor.
 */

/** Arquivo das introduções. */
const INTROS_URL = './data/introducoes.json';

/**
 * Busca as introduções uma vez só. Se falhar, a próxima chamada tenta de novo.
 * @returns {Promise<Map<string, object>>} Introdução de cada livro.
 */
function loadIntros() {
  state.intro.promise ??= fetch(INTROS_URL).then(async (response) => {
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    state.intro.books = readBookIntros(await response.json());
    return state.intro.books;
  }).catch((error) => {
    state.intro.promise = null;
    throw error;
  });
  return state.intro.promise;
}

/**
 * Atualiza as entradas do leitor: o botão da barra e, no capítulo 1, o cartão "Antes de ler ...".
 * O cartão aparece já com um texto geral e troca pela frase do livro quando o arquivo chega; a altura
 * é reservada no CSS, para o texto da Bíblia não pular.
 * @returns {void}
 */
function renderIntroEntry() {
  const bookId = state.currentBookId;
  const reading = Boolean(bookId) && !state.globalSearch && state.currentVerses.length > 0;
  const name = reading ? getBookName(bookId) : '';
  elements.introOpen.disabled = !reading;
  elements.introOpen.setAttribute('aria-label', reading ? `Sobre o livro: introdução de ${name}` : 'Sobre o livro');

  const showCard = reading && state.currentChapter === 1 && !state.searchMatches;
  elements.introCard.hidden = !showCard;
  if (!showCard) return;
  elements.introCardTitle.textContent = `Antes de ler ${name}`;
  const intro = state.intro.books?.get(bookId);
  elements.introCardText.textContent = intro?.frase ?? 'Quem escreveu, quando, para quem e do que trata.';
  if (!state.intro.books) {
    loadIntros().then((books) => {
      // A pessoa pode já ter aberto outro capítulo enquanto o arquivo chegava.
      const phrase = books.get(bookId)?.frase;
      if (phrase && state.currentBookId === bookId && !elements.introCard.hidden) elements.introCardText.textContent = phrase;
    }).catch((error) => {
      console.info('[introdução] Não foi possível carregar as introduções.', error.message);
    });
  }
}

/**
 * Bíblia já carregada na versão que a pessoa lê (para mostrar versículos dentro da janela).
 * @returns {Array<object>} Livros, ou lista vazia enquanto carrega.
 */
function introBible() {
  return state.searchBooks.length ? state.searchBooks : state.bpmBooks;
}

/**
 * Abre a introdução de um livro.
 * @param {string} bookId Livro.
 * @param {{opener?: Element|null}} [options] opener: quem abriu (o foco volta para ele ao fechar).
 * @returns {Promise<void>}
 */
async function openIntro(bookId, { opener = document.activeElement } = {}) {
  if (!bookId) return;
  if (!elements.introDialog.open) {
    state.intro.opener = opener;
    // O painel "Aa" fecha, para não ficar aberto atrás da janela.
    setTextSizePanel(false);
    elements.introDialog.showModal();
  }
  state.intro.bookId = bookId;
  elements.introTitle.textContent = getBookName(bookId);
  elements.introEyebrow.textContent = 'SOBRE O LIVRO';
  elements.introDialog.scrollTop = 0;
  elements.introTitle.focus({ preventScroll: true });

  if (!state.intro.books) {
    showIntroStatus('Carregando a introdução…');
    try {
      await loadIntros();
    } catch (error) {
      console.warn('[introdução] Falha ao carregar.', error);
      if (state.intro.bookId === bookId) {
        showIntroStatus('Não foi possível carregar a introdução. Confira a internet e tente de novo.', { retry: true });
      }
      return;
    }
    // Enquanto carregava, a janela pode ter sido fechada ou passado para outro livro.
    if (!elements.introDialog.open || state.intro.bookId !== bookId) return;
  }
  renderIntro(bookId);
}

/**
 * Mostra um aviso no lugar da introdução (carregando ou erro).
 * @param {string} message Texto; vazio volta a mostrar a introdução.
 * @param {{retry?: boolean}} [options] retry: mostra "Tentar de novo".
 * @returns {void}
 */
function showIntroStatus(message, { retry = false } = {}) {
  elements.introStatus.hidden = !message;
  elements.introStatusText.textContent = message;
  elements.introRetry.hidden = !retry;
  elements.introBody.hidden = Boolean(message);
}

/**
 * Preenche a janela com a introdução do livro.
 * @param {string} bookId Livro.
 * @returns {void}
 */
function renderIntro(bookId) {
  const intro = state.intro.books.get(bookId);
  if (!intro) {
    showIntroStatus('Este livro ainda não tem introdução.');
    return;
  }
  showIntroStatus('');
  const name = getBookName(bookId);
  const testament = isNewTestament(bookId) ? 'NOVO TESTAMENTO' : 'ANTIGO TESTAMENTO';
  elements.introEyebrow.textContent = `${testament} · ${INTRO_GROUPS[intro.grupo].toUpperCase()}`;
  elements.introPhrase.textContent = intro.frase;
  renderIntroFacts(intro, bookId);
  renderIntroText(elements.introAuthor, [intro.autor]);
  renderIntroText(elements.introDate, [intro.epoca]);
  renderIntroText(elements.introAudience, [intro.destino]);
  renderIntroText(elements.introContext, [intro.contexto]);
  renderIntroText(elements.introSummary, intro.resumo);
  renderIntroText(elements.introTip, [intro.dica]);
  renderIntroText(elements.introLinks, [intro.ligacao]);
  renderIntroSections(intro, bookId);
  renderIntroVerses(intro);

  const here = isReadingBook(bookId);
  elements.introRead.textContent = here && state.currentChapter > 1
    ? `Continuar em ${name} ${state.currentChapter}`
    : `Ler ${name} 1`;
  const { previous, next } = introNeighbors(state.books, state.intro.books, bookId);
  for (const [button, book, side] of [[elements.introPrevious, previous, 'anterior'], [elements.introNext, next, 'seguinte']]) {
    button.hidden = !book;
    button.dataset.bookId = book?.id ?? '';
    button.textContent = side === 'anterior' ? `← ${book?.name ?? ''}` : `${book?.name ?? ''} →`;
    button.setAttribute('aria-label', `Introdução do livro ${side}: ${book?.name ?? ''}`);
  }
}

/**
 * Diz se o livro é do Novo Testamento (pela ordem dos livros do app).
 * @param {string} bookId Livro.
 * @returns {boolean} true se for.
 */
function isNewTestament(bookId) {
  const position = (id) => state.books.findIndex((book) => book.id === id);
  return position(bookId) >= position(NEW_TESTAMENT_FIRST_BOOK);
}

/**
 * Diz se o livro é o que está aberto no leitor (e não uma lista de resultados da busca).
 * @param {string} bookId Livro.
 * @returns {boolean} true se for.
 */
function isReadingBook(bookId) {
  return state.currentBookId === bookId && !state.globalSearch && state.currentVerses.length > 0;
}

/**
 * Linha curta: capítulos, tempo de leitura e quantos a pessoa já leu.
 * @param {object} intro Introdução.
 * @param {string} bookId Livro.
 * @returns {void}
 */
function renderIntroFacts(intro, bookId) {
  const chapters = introChapterCount(intro);
  const time = introReadingTime(countBookWords(introBible().find((book) => book.id === bookId)));
  let read = 0;
  for (let chapter = 1; chapter <= chapters; chapter += 1) {
    if (isChapterRead(bookId, chapter)) read += 1;
  }
  const facts = [chaptersLabel(chapters)];
  if (time) facts.push(`cerca de ${time} de leitura`);
  if (read === chapters) facts.push('você já leu inteiro');
  else if (read) facts.push(read === 1 ? 'você já leu 1' : `você já leu ${read}`);
  elements.introFacts.textContent = facts.join(' · ');
}

/**
 * Quantos capítulos o livro tem (a divisão vai sempre até o último; há teste conferindo).
 * @param {object} intro Introdução.
 * @returns {number} Capítulos.
 */
function introChapterCount(intro) {
  return intro.sections.at(-1).range.endChapter;
}

/**
 * Escreve parágrafos, com as referências bíblicas como botões que mostram o versículo ali mesmo.
 * @param {HTMLElement} container Onde escrever.
 * @param {string[]} paragraphs Parágrafos.
 * @returns {void}
 */
function renderIntroText(container, paragraphs) {
  container.replaceChildren(...paragraphs.map((text) => {
    const paragraph = document.createElement('p');
    for (const piece of splitIntroText(text, state.books)) {
      if (piece.type === 'text') {
        paragraph.append(piece.text);
        continue;
      }
      const button = mapElement('button', 'intro-ref', piece.text);
      button.type = 'button';
      button.setAttribute('aria-expanded', 'false');
      button.addEventListener('click', () => toggleIntroPreview(button, paragraph, piece));
      paragraph.append(button);
    }
    return paragraph;
  }));
}

/**
 * Mostra (ou esconde) o texto de uma referência logo abaixo do parágrafo, sem tirar a pessoa da
 * introdução. Uma prévia aberta por vez.
 * @param {HTMLButtonElement} button Referência tocada.
 * @param {HTMLElement} paragraph Parágrafo dela.
 * @param {object} ref Referência (splitIntroText).
 * @returns {void}
 */
function toggleIntroPreview(button, paragraph, ref) {
  const wasOpen = button.getAttribute('aria-expanded') === 'true';
  closeIntroPreview();
  if (wasOpen) return;
  const { verses, more } = introPassage(introBible(), ref);
  if (!verses.length) {
    // A Bíblia do aparelho ainda não carregou: abre no leitor, que tem como buscar o capítulo.
    leaveIntro(() => openVerse(ref.bookId, ref.chapter, ref.verse));
    return;
  }
  const box = mapElement('div', 'intro-preview');
  box.setAttribute('role', 'status');
  const text = mapElement('p', 'intro-preview-text');
  verses.forEach((verse, index) => {
    const chapterChanged = index > 0 && verse.chapter !== verses[index - 1].chapter;
    const number = mapElement('sup', '', chapterChanged ? `${verse.chapter}:${verse.number}` : String(verse.number));
    text.append(number, ` ${verse.text.trim()} `);
  });
  if (more) text.append('…');
  const open = mapElement('button', 'text-button intro-preview-open', more ? `Ler ${ref.text} inteiro →` : `Abrir ${ref.text} no leitor →`);
  open.type = 'button';
  open.addEventListener('click', () => leaveIntro(() => openVerse(ref.bookId, ref.chapter, ref.verse)));
  box.append(mapElement('p', 'intro-preview-ref', `${ref.text} · ${versionOf(state.version).sigla}`), text, open);
  paragraph.after(box);
  button.setAttribute('aria-expanded', 'true');
}

/**
 * Fecha a prévia aberta, se houver.
 * @returns {void}
 */
function closeIntroPreview() {
  elements.introBody.querySelector('.intro-preview')?.remove();
  elements.introBody.querySelector('.intro-ref[aria-expanded="true"]')?.setAttribute('aria-expanded', 'false');
}

/**
 * Divisão do livro: cada parte é um botão que abre o primeiro capítulo dela, com "Você está aqui" na
 * parte do capítulo aberto.
 * @param {object} intro Introdução.
 * @param {string} bookId Livro.
 * @returns {void}
 */
function renderIntroSections(intro, bookId) {
  const total = introChapterCount(intro);
  const current = isReadingBook(bookId) ? introSectionAt(intro.sections, state.currentChapter) : -1;
  elements.introOutline.replaceChildren(...intro.sections.map(({ range, title }, index) => {
    const button = mapElement('button', `intro-section${index === current ? ' is-current' : ''}`);
    button.type = 'button';
    button.append(mapElement('span', 'intro-section-range', introRangeLabel(range, total)), mapElement('span', 'intro-section-title', title));
    if (index === current) {
      button.setAttribute('aria-current', 'true');
      button.append(mapElement('span', 'intro-section-here', 'Você está aqui'));
    }
    button.addEventListener('click', () => leaveIntro(() => openIntroChapter(bookId, range.chapter, range.verse)));
    const item = document.createElement('li');
    item.append(button);
    return item;
  }));
}

/**
 * Versículos para guardar, com o texto da versão que a pessoa lê. Tocar abre no leitor, onde dá para
 * favoritar, marcar e compartilhar.
 * @param {object} intro Introdução.
 * @returns {void}
 */
function renderIntroVerses(intro) {
  elements.introVerses.replaceChildren(...intro.verses.map((ref) => {
    const label = `${getBookName(ref.bookId)} ${ref.chapter}:${ref.verse}`;
    const text = introPassage(introBible(), ref).verses[0]?.text.trim() ?? '';
    const button = mapElement('button', 'intro-verse');
    button.type = 'button';
    if (text) button.append(mapElement('span', 'intro-verse-text', text));
    button.append(mapElement('span', 'intro-verse-ref', `${label} →`));
    button.addEventListener('click', () => leaveIntro(() => openVerse(ref.bookId, ref.chapter, ref.verse)));
    const item = document.createElement('li');
    item.append(button);
    return item;
  }));
}

/**
 * Abre um capítulo pela introdução e leva a tela ao começo da leitura (ou ao versículo onde a parte começa).
 * @param {string} bookId Livro.
 * @param {number} chapter Capítulo.
 * @param {number|null} verse Versículo onde a parte começa, ou null.
 * @returns {Promise<void>}
 */
async function openIntroChapter(bookId, chapter, verse = null) {
  if (verse > 1) {
    await openVerse(bookId, chapter, verse);
    return;
  }
  activateView('reader');
  if (await loadChapter(bookId, chapter)) {
    elements.readerToolbar.scrollIntoView({ behavior: 'auto', block: 'start' });
    elements.chapterTitle.focus({ preventScroll: true });
  }
}

/**
 * Fecha a janela (e a do mapa, se foi por ela) para ir a outro lugar; o foco não volta para quem abriu.
 * @param {() => unknown} action O que fazer depois de fechar.
 * @returns {void}
 */
function leaveIntro(action) {
  state.intro.opener = null;
  elements.introDialog.close();
  if (elements.mapBookDialog.open) elements.mapBookDialog.close();
  action();
}

/**
 * Botão principal: volta à leitura, se o livro já está aberto, ou abre o capítulo 1.
 * @returns {void}
 */
function readFromIntro() {
  const { bookId } = state.intro;
  if (isReadingBook(bookId)) {
    leaveIntro(() => {
      activateView('reader');
      elements.chapterTitle.focus();
    });
    return;
  }
  leaveIntro(() => openIntroChapter(bookId, 1));
}

/**
 * Liga o botão da barra, o cartão do capítulo 1, o botão do Mapa da leitura e a janela.
 * @returns {void}
 */
function initializeIntros() {
  elements.introOpen.addEventListener('click', () => openIntro(state.currentBookId, { opener: elements.introOpen }));
  elements.introCard.addEventListener('click', () => openIntro(state.currentBookId, { opener: elements.introCard }));
  elements.mapBookIntro.addEventListener('click', () => openIntro(state.map.bookId, { opener: elements.mapBookIntro }));
  elements.closeIntro.addEventListener('click', () => elements.introDialog.close());
  elements.introRetry.addEventListener('click', () => openIntro(state.intro.bookId));
  elements.introRead.addEventListener('click', readFromIntro);
  for (const button of [elements.introPrevious, elements.introNext]) {
    button.addEventListener('click', () => openIntro(button.dataset.bookId));
  }
  closeDialogOnBackdrop(elements.introDialog);
  elements.introDialog.addEventListener('close', () => {
    const { opener } = state.intro;
    state.intro.opener = null;
    state.intro.bookId = null;
    if (opener?.isConnected && typeof opener.focus === 'function') opener.focus({ preventScroll: true });
  });
}

/* ===================== Troca de aparelho ===================== */

/** Onde o aparelho antigo guarda o código ativo e o token dele (para a janela reabrir no código). */
const TRANSFER_STORAGE_KEY = 'biblia-viva:troca-v1';
/** De quanto em quanto tempo o aparelho antigo pergunta se o novo já recebeu. */
const TRANSFER_POLL_MS = 4000;

/**
 * Lê o que o aparelho guardou da troca: o token (sempre o mesmo neste aparelho) e o código ativo.
 * @returns {{dono: string, ativo: {code: string, id: string, expira: number}|null}} Estado.
 */
function readTransferStore() {
  let raw = null;
  try {
    raw = JSON.parse(localStorage.getItem(TRANSFER_STORAGE_KEY) || 'null');
  } catch {
    raw = null;
  }
  const dono = /^[0-9a-f]{64}$/.test(raw?.dono ?? '') ? raw.dono : generateOwnerToken();
  const active = raw?.ativo;
  const valid = active && /^[0-9a-f]{64}$/.test(active.id ?? '') && normalizeTransferCode(active.code).ok
    && Number.isFinite(active.expira);
  return { dono, ativo: valid ? { code: active.code, id: active.id, expira: active.expira } : null };
}

/**
 * Guarda o token e o código ativo deste aparelho (o código só fica aqui, nunca vai ao servidor).
 * @param {{code: string, id: string, expira: number}|null} active Código ativo, ou null.
 * @returns {void}
 */
function saveTransferStore(active) {
  try {
    const { dono } = readTransferStore();
    localStorage.setItem(TRANSFER_STORAGE_KEY, JSON.stringify({ dono, ativo: active ? { code: active.code, id: active.id, expira: active.expira } : null }));
  } catch (error) {
    console.warn('[troca] Não foi possível guardar o código.', error);
  }
}

/**
 * Liga a troca de aparelho quando o servidor está configurado (o mesmo das notificações e grupos).
 * Sem servidor, o botão do rodapé nem aparece.
 * @returns {void}
 */
function initializeTransfer() {
  state.transfer.enabled = isGroupServer(notifyConfig.workerUrl);
  elements.transferOpen.hidden = !state.transfer.enabled;
  if (!state.transfer.enabled) return;
  state.transfer.api = createTransferApi({ baseUrl: notifyConfig.workerUrl });
  // Guarda o token já na primeira vez (o mesmo token apaga o código anterior ao gerar outro).
  const store = readTransferStore();
  try {
    localStorage.setItem(TRANSFER_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Sem armazenamento, a troca ainda funciona nesta visita.
  }
  state.transfer.active = store.ativo && store.ativo.expira > Date.now() ? { ...store.ativo, situacao: 'aguardando' } : null;
  if (!state.transfer.active && store.ativo) saveTransferStore(null);

  elements.transferOpen.addEventListener('click', () => openTransferDialog());
  document.querySelector('#close-transfer').addEventListener('click', () => elements.transferDialog.close());
  closeDialogOnBackdrop(elements.transferDialog);
  elements.transferDialog.addEventListener('close', () => {
    stopTransferTimers();
    // Dados recebidos e não confirmados não ficam na memória.
    state.transfer.incoming = null;
  });
  document.querySelector('#transfer-choose-send').addEventListener('click', () => showTransferSend());
  document.querySelector('#transfer-choose-receive').addEventListener('click', () => setTransferView('receber'));
  for (const back of document.querySelectorAll('[data-transfer-back]')) {
    back.addEventListener('click', () => setTransferView('inicio'));
  }
  elements.transferGenerate.addEventListener('click', () => runTransferAction(createTransferCode));
  elements.transferNew.addEventListener('click', () => runTransferAction(createTransferCode));
  elements.transferCancel.addEventListener('click', () => runTransferAction(cancelTransferCode));
  elements.transferCopy.addEventListener('click', copyTransferCode);
  elements.transferInput.addEventListener('input', formatTransferInput);
  elements.transferReceive.addEventListener('submit', (event) => {
    event.preventDefault();
    runTransferAction(fetchTransferData);
  });
  elements.transferApply.addEventListener('click', () => runTransferAction(applyTransferData));
  elements.transferDiscard.addEventListener('click', () => {
    state.transfer.incoming = null;
    setTransferView('inicio', { message: 'Nada mudou neste aparelho. Para tentar de novo, gere outro código no aparelho antigo.' });
  });
  elements.transferDoneAction.addEventListener('click', () => {
    if (state.transfer.view === 'vencido') {
      runTransferAction(createTransferCode);
    } else {
      elements.transferDialog.close();
    }
  });
  // Voltou para a tela com o código aberto: pergunta logo se o outro aparelho já recebeu.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && elements.transferDialog.open && state.transfer.view === 'codigo') {
      pollTransferStatus();
    }
  });
}

/**
 * Abre a janela: no código ativo (se houver) ou na escolha entre aparelho antigo e novo.
 * @returns {void}
 */
function openTransferDialog() {
  // Abre antes de escolher o passo: o relógio e o foco só ligam com a janela aberta.
  if (!elements.transferDialog.open) elements.transferDialog.showModal();
  const active = state.transfer.active;
  if (active && active.expira > Date.now()) {
    setTransferView('codigo');
    pollTransferStatus();
  } else {
    if (active) clearActiveTransfer();
    setTransferView('inicio');
  }
}

/**
 * Mostra um passo da janela e acerta título, foco e relógio.
 * @param {'inicio'|'enviar'|'codigo'|'receber'|'confirmar'|'enviado'|'vencido'|'recebido'} view Passo.
 * @param {{message?: string, error?: boolean}} [options] Aviso no topo da janela.
 * @returns {void}
 */
function setTransferView(view, { message = '', error = false } = {}) {
  state.transfer.view = view;
  const sections = {
    inicio: elements.transferStart,
    enviar: elements.transferSend,
    codigo: elements.transferCodeView,
    receber: elements.transferReceive,
    confirmar: elements.transferConfirm,
    enviado: elements.transferDone,
    vencido: elements.transferDone,
    recebido: elements.transferDone,
  };
  for (const section of new Set(Object.values(sections))) {
    section.hidden = section !== sections[view];
  }
  const titles = {
    inicio: 'Levar seus dados para outro aparelho',
    enviar: 'Este é o aparelho antigo',
    codigo: 'Seu código',
    receber: 'Este é o aparelho novo',
    confirmar: 'Confira o que chegou',
    enviado: 'Pronto!',
    vencido: 'O código venceu',
    recebido: 'Pronto!',
  };
  elements.transferTitle.textContent = titles[view];
  showTransferMessage(message, error);
  stopTransferTimers();
  if (view === 'codigo') {
    renderTransferCode();
    // Com a janela fechada (a pessoa fechou enquanto o código era gerado), nada fica rodando.
    if (elements.transferDialog.open) startTransferTimers();
  }
  if (view === 'vencido') {
    elements.transferDoneTitle.textContent = 'Este código não vale mais.';
    elements.transferDoneText.textContent = 'Nada foi levado e os dados continuam neste aparelho. Gere outro código e digite no aparelho novo em até 15 minutos.';
    elements.transferDoneAction.textContent = 'Gerar outro código';
  }
  if (view === 'enviado') {
    elements.transferDoneTitle.textContent = 'O outro aparelho recebeu seus dados.';
    elements.transferDoneText.textContent = 'Tudo continua neste aparelho também. O servidor já apagou a cópia que levou os dados.';
    elements.transferDoneAction.textContent = 'Fechar';
  }
  if (view === 'receber') {
    elements.transferInput.value = '';
    showTransferInputError('');
  }
  // Foco no título do passo: quem usa leitor de tela ouve onde está.
  if (elements.transferDialog.open) {
    if (view === 'receber') {
      elements.transferInput.focus();
    } else {
      elements.transferTitle.focus({ preventScroll: true });
    }
  }
  renderTransferBusy();
}

/**
 * Aviso no topo da janela (erro em vermelho).
 * @param {string} message Texto (vazio esconde).
 * @param {boolean} [error] É erro?
 * @returns {void}
 */
function showTransferMessage(message, error = false) {
  elements.transferMessage.textContent = message;
  elements.transferMessage.hidden = !message;
  elements.transferMessage.classList.toggle('is-error', Boolean(message) && error);
}

/**
 * Erro do campo do código (fica ligado ao campo para o leitor de tela).
 * @param {string} message Texto (vazio esconde).
 * @returns {void}
 */
function showTransferInputError(message) {
  elements.transferInputError.textContent = message;
  elements.transferInputError.hidden = !message;
  elements.transferInput.setAttribute('aria-invalid', String(Boolean(message)));
}

/**
 * Trava os botões durante uma ação e mostra o que está acontecendo.
 * @returns {void}
 */
function renderTransferBusy() {
  const busy = state.transfer.busy;
  for (const button of [elements.transferGenerate, elements.transferNew, elements.transferCancel, elements.transferFetch, elements.transferApply, elements.transferDiscard, elements.transferDoneAction]) {
    button.disabled = busy;
  }
  elements.transferInput.readOnly = busy;
  elements.transferGenerate.textContent = busy && state.transfer.view === 'enviar' ? 'Preparando…' : 'Gerar código';
  elements.transferFetch.textContent = busy && state.transfer.view === 'receber' ? 'Conferindo o código…' : 'Buscar meus dados';
  elements.transferApply.textContent = busy && state.transfer.view === 'confirmar' ? 'Trazendo…' : 'Trazer para este aparelho';
}

/**
 * Roda uma ação com os botões travados; erro vira aviso amigável na janela.
 * @param {() => Promise<void>} action Ação.
 * @returns {Promise<void>}
 */
async function runTransferAction(action) {
  if (state.transfer.busy) return;
  state.transfer.busy = true;
  renderTransferBusy();
  try {
    await action();
  } catch (error) {
    if (!(error instanceof TransferError)) console.error('[troca] Falha na troca de aparelho.', error);
    const message = transferErrorMessage(error);
    if (state.transfer.view === 'receber') {
      showTransferInputError(message);
      elements.transferInput.focus();
    } else {
      showTransferMessage(message, true);
    }
  } finally {
    state.transfer.busy = false;
    renderTransferBusy();
  }
}

/**
 * Mensagem para a pessoa a partir do erro.
 * @param {unknown} error Erro.
 * @returns {string} Mensagem.
 */
function transferErrorMessage(error) {
  if (error instanceof TransferError) {
    if (error.motivo === 'muitas-tentativas' || error.motivo === 'muitos-codigos') {
      return `${error.message.replace(/ Espere alguns minutos e tente de novo\.$/, '')} Espere ${describeWait(error.esperar ?? 900)} e tente de novo.`;
    }
    return error.message;
  }
  if (error instanceof TypeError || error instanceof SyntaxError) {
    // Backup recusado pela conferência (versão diferente do app, dado estragado).
    return `Os dados recebidos não puderam ser usados: ${error.message}`;
  }
  if (error instanceof DOMException) {
    return 'O navegador não deixou gravar os dados. Confira o espaço do aparelho e tente de novo.';
  }
  return 'Algo deu errado na troca. Tente de novo.';
}

/**
 * Passo "aparelho antigo": mostra o que vai.
 * @returns {void}
 */
function showTransferSend() {
  const lines = describeTransfer(buildLocalBackup(), { planTitle: (id) => findPlan(state.plans.list, id)?.title ?? null });
  elements.transferSendList.replaceChildren(...(lines.length ? lines : ['Ainda não há nada guardado neste aparelho.']).map((line) => {
    const item = document.createElement('li');
    item.textContent = line;
    return item;
  }));
  setTransferView('enviar');
}

/**
 * Gera um código: embaralha o backup completo com ele e guarda no servidor por 15 minutos.
 * Se o servidor disser que o id já existe (raríssimo), sorteia outro.
 * @returns {Promise<void>}
 */
async function createTransferCode() {
  if (!navigator.onLine) throw new TransferError('Sem internet agora. Conecte e tente de novo.', { motivo: 'rede' });
  const backup = buildLocalBackup();
  const { dono } = readTransferStore();
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const code = generateTransferCode();
    const { id, key } = await deriveTransferKeys(code);
    const dados = await sealTransfer(backup, key);
    try {
      const response = await state.transfer.api.criar({ id, dono, dados });
      const expira = Date.now() + Math.min(TRANSFER_TTL_MS, Math.max(0, (response.expira ?? 0) - Date.now()) || TRANSFER_TTL_MS);
      state.transfer.active = { code, id, expira, situacao: 'aguardando' };
      saveTransferStore(state.transfer.active);
      setTransferView('codigo');
      return;
    } catch (error) {
      if (!(error instanceof TransferError) || error.motivo !== 'repetido') throw error;
    }
  }
  throw new TransferError('Não deu para gerar um código agora. Tente de novo.', { motivo: 'repetido' });
}

/**
 * Cancela o código ativo: o servidor apaga os dados na hora.
 * @returns {Promise<void>}
 */
async function cancelTransferCode() {
  const { dono } = readTransferStore();
  await state.transfer.api.cancelar({ dono });
  clearActiveTransfer();
  setTransferView('inicio', { message: 'Código cancelado. O servidor já apagou os dados dele.' });
}

/**
 * Esquece o código ativo deste aparelho.
 * @returns {void}
 */
function clearActiveTransfer() {
  state.transfer.active = null;
  saveTransferStore(null);
}

/**
 * Escreve o código grande, soletrado para leitores de tela.
 * @returns {void}
 */
function renderTransferCode() {
  const active = state.transfer.active;
  if (!active) return;
  elements.transferCode.textContent = formatTransferCode(active.code);
  elements.transferCode.setAttribute('aria-label', `Código: ${[...active.code].join(' ')}`);
  elements.transferCopy.textContent = 'Copiar código';
  renderTransferCountdown();
}

/**
 * Atualiza o relógio do código; quando zera, mostra o passo "venceu".
 * @returns {void}
 */
function renderTransferCountdown() {
  const active = state.transfer.active;
  if (!active) return;
  const left = active.expira - Date.now();
  if (left <= 0) {
    clearActiveTransfer();
    setTransferView('vencido');
    return;
  }
  elements.transferCountdown.textContent = `Vale por mais ${formatCountdown(left)}`;
}

/**
 * Liga o relógio (1 s) e a pergunta ao servidor (4 s) enquanto o código está na tela.
 * @returns {void}
 */
function startTransferTimers() {
  stopTransferTimers();
  state.transfer.tickTimer = window.setInterval(renderTransferCountdown, 1000);
  state.transfer.pollTimer = window.setInterval(() => {
    if (document.visibilityState === 'visible') pollTransferStatus();
  }, TRANSFER_POLL_MS);
}

/**
 * Desliga o relógio e a pergunta ao servidor.
 * @returns {void}
 */
function stopTransferTimers() {
  window.clearInterval(state.transfer.tickTimer);
  window.clearInterval(state.transfer.pollTimer);
  state.transfer.tickTimer = 0;
  state.transfer.pollTimer = 0;
}

/**
 * Pergunta ao servidor se o aparelho novo já recebeu (uma pergunta por vez; falha de rede só espera a próxima).
 * @returns {Promise<void>}
 */
async function pollTransferStatus() {
  const active = state.transfer.active;
  if (!active || state.transfer.polling) return;
  state.transfer.polling = true;
  try {
    const { dono } = readTransferStore();
    const { situacao } = await state.transfer.api.situacao({ id: active.id, dono });
    // A janela pode ter mudado enquanto a resposta vinha.
    if (state.transfer.active !== active) return;
    if (situacao === 'recebido') {
      clearActiveTransfer();
      if (elements.transferDialog.open) setTransferView('enviado');
      announce('O outro aparelho recebeu seus dados.');
    } else if (situacao === 'vencido' || situacao === 'encerrado') {
      clearActiveTransfer();
      if (elements.transferDialog.open) setTransferView('vencido');
    }
  } catch (error) {
    // Sem internet por um instante: tenta de novo na próxima rodada.
    if (!(error instanceof TransferError)) console.warn('[troca] Falha ao conferir o código.', error);
  } finally {
    state.transfer.polling = false;
  }
}

/**
 * Copia o código (com o traço) para colar numa mensagem para si mesmo.
 * @returns {Promise<void>}
 */
async function copyTransferCode() {
  const active = state.transfer.active;
  if (!active) return;
  try {
    await navigator.clipboard.writeText(formatTransferCode(active.code));
    elements.transferCopy.textContent = 'Copiado!';
    announce('Código copiado.');
  } catch {
    elements.transferCopy.textContent = 'Não deu para copiar';
  }
  window.setTimeout(() => {
    if (state.transfer.view === 'codigo') elements.transferCopy.textContent = 'Copiar código';
  }, 2500);
}

/**
 * Enquanto a pessoa digita: maiúsculas e o traço depois da 4ª letra, sem atrapalhar quem apaga.
 * @param {InputEvent} event Evento.
 * @returns {void}
 */
function formatTransferInput(event) {
  showTransferInputError('');
  if (event.inputType?.startsWith('delete')) return;
  const clean = elements.transferInput.value.toUpperCase().replace(/[\s.\-–—_]/g, '').slice(0, 12);
  elements.transferInput.value = clean.length > 4 ? `${clean.slice(0, 4)}-${clean.slice(4)}` : clean;
}

/**
 * Aparelho novo: busca os dados pelo código, abre, confere e mostra o resumo para confirmar.
 * @returns {Promise<void>}
 */
async function fetchTransferData() {
  const typed = normalizeTransferCode(elements.transferInput.value);
  if (!typed.ok) {
    showTransferInputError(codeFormatMessage(typed));
    elements.transferInput.focus();
    return;
  }
  if (!navigator.onLine) throw new TransferError('Sem internet agora. Conecte e tente de novo.', { motivo: 'rede' });
  if (!state.books.length) throw new TransferError('A Bíblia ainda está carregando. Espere um instante e tente de novo.', { motivo: 'carregando' });
  const { id, key } = await deriveTransferKeys(typed.code);
  const { dados } = await state.transfer.api.buscar({ id });
  const backup = await prepareBackup(await openTransfer(dados, key));
  state.transfer.incoming = backup;
  const lines = describeTransfer(backup, { planTitle: (planId) => findPlan(state.plans.list, planId)?.title ?? null });
  elements.transferConfirmList.replaceChildren(...(lines.length ? lines : ['O aparelho antigo ainda não tinha nada guardado.']).map((line) => {
    const item = document.createElement('li');
    item.textContent = line;
    return item;
  }));
  // Só avisa da substituição quando este aparelho já tem algo guardado.
  const hasData = state.favorites.length > 0 || Object.keys(state.notes).length > 0 || Object.keys(state.highlights).length > 0
    || Object.keys(state.plans.data.progress).length > 0 || state.streak.current > 0;
  elements.transferReplace.hidden = !hasData;
  setTransferView('confirmar');
}

/**
 * Aparelho novo: grava os dados recebidos e recarrega o app com o aviso de pronto.
 * @returns {Promise<void>}
 */
async function applyTransferData() {
  const backup = state.transfer.incoming;
  if (!backup) {
    setTransferView('receber');
    return;
  }
  await applyBackup(backup);
  state.transfer.incoming = null;
  const notify = backup.preferences?.notifyTime
    ? ` Para receber o lembrete das ${formatNotifyTime(backup.preferences.notifyTime)} aqui, ligue a notificação neste aparelho.`
    : '';
  reloadWithNotice(`Pronto! Seus dados chegaram do outro aparelho.${notify}`);
}

/* ===================== Cópia na nuvem ("Proteger meus dados") =====================
 * Uma cópia trancada de tudo o que é da pessoa, guardada no servidor (o mesmo Worker dos grupos, num
 * banco D1 próprio) e atualizada sozinha. Protege com a chave de acesso do celular (digital, rosto ou
 * PIN) ou com um código de recuperação. O servidor não consegue ler nada (veja src/cloud-backup.mjs).
 *
 * Quando copia (só se algo mudou desde a última cópia, comparando a impressão digital dos dados):
 * - ao esconder ou fechar o app (pagehide/visibilitychange), que é quando a leitura termina;
 * - a cada 10 minutos com o app aberto; quando a internet volta; e em "Copiar agora".
 * Quando confere se outro aparelho mudou a cópia: ao abrir (no máximo a cada 6 horas), em "Copiar agora"
 * e quando o servidor recusa a gravação por ter uma versão mais nova (aí junta os dois e grava de novo).
 * A mudança de outro aparelho só é aplicada ao abrir ou voltar ao app (recarrega com aviso), nunca no
 * meio da leitura, com uma janela aberta ou com texto sendo digitado.
 */

/**
 * Lê o estado da proteção guardado neste aparelho.
 * @returns {object} Estado (normalizeCloudState).
 */
function readCloudState() {
  try {
    return normalizeCloudState(JSON.parse(localStorage.getItem(CLOUD_STORAGE_KEY) || 'null'));
  } catch {
    return emptyCloudState();
  }
}

/**
 * Guarda o estado da proteção (sem proteção e sem aviso, apaga a chave do navegador).
 * @param {object} next Estado completo.
 * @returns {void}
 */
function saveCloudState(next) {
  state.cloud.data = next;
  try {
    if (next.endereco || next.aviso) {
      localStorage.setItem(CLOUD_STORAGE_KEY, JSON.stringify(next));
    } else {
      localStorage.removeItem(CLOUD_STORAGE_KEY);
    }
  } catch (error) {
    console.warn('[cópia] Não foi possível guardar o estado da proteção.', error);
  }
}

/**
 * Muda só alguns campos do estado da proteção.
 * @param {object} changes Campos.
 * @returns {void}
 */
function updateCloudState(changes) {
  saveCloudState({ ...state.cloud.data, ...changes });
}

/**
 * Guarda o cadeado neste aparelho: no IndexedDB, como chave que não pode ser copiada para fora.
 * Sem IndexedDB (navegação privada em alguns navegadores), devolve os bytes para ficarem no estado.
 * @param {string} endereco Endereço da cópia (para conferir na hora de ler).
 * @param {Uint8Array} keyBytes Material do cadeado.
 * @returns {Promise<string|null>} Bytes em base64url quando o IndexedDB falhou; senão null.
 */
async function storeCloudKey(endereco, keyBytes) {
  const key = await importCloudKey(keyBytes);
  const saved = await writeDbKey(CLOUD_KEY_DB_KEY, { endereco, chave: key }, { structured: true });
  state.cloud.key = key;
  state.cloud.keyFor = endereco;
  state.cloud.locked = false;
  return saved ? null : toBase64Url(keyBytes);
}

/**
 * Carrega o cadeado da proteção ligada. Com o código, refaz sozinho se o IndexedDB tiver sido apagado;
 * com a chave de acesso, precisa da pessoa ("Usar a chave de acesso").
 * @returns {Promise<CryptoKey|null>} Cadeado, ou null se precisar da pessoa.
 */
async function loadCloudKey() {
  const data = state.cloud.data;
  if (!data.endereco) return null;
  if (state.cloud.key && state.cloud.keyFor === data.endereco) return state.cloud.key;
  let key = null;
  if (data.chave) {
    key = await importCloudKey(fromBase64Url(data.chave));
  } else {
    const stored = await readDbKey(CLOUD_KEY_DB_KEY);
    if (stored?.endereco === data.endereco && stored.chave?.type === 'secret') key = stored.chave;
  }
  if (!key && data.metodo === 'codigo' && data.codigo) {
    const keys = await deriveCloudKeys(await secretFromCode(data.codigo));
    if (keys.endereco === data.endereco) {
      const raw = await storeCloudKey(keys.endereco, keys.keyBytes);
      if (raw) updateCloudState({ chave: raw });
      return state.cloud.key;
    }
  }
  state.cloud.key = key;
  state.cloud.keyFor = key ? data.endereco : null;
  return key;
}

/**
 * Pede ao navegador para não apagar os dados do app sozinho quando faltar espaço
 * (navigator.storage.persist). Não impede a pessoa de limpar; por isso a cópia na nuvem.
 * @returns {void}
 */
function requestPersistentStorage() {
  try {
    navigator.storage?.persist?.().catch(() => {});
  } catch {
    // Navegador sem o recurso: segue sem ele.
  }
}

/**
 * Liga a cópia na nuvem quando o servidor está configurado (o mesmo dos grupos e da troca).
 * Sem servidor, nada aparece.
 * @returns {void}
 */
function initializeCloud() {
  state.cloud.enabled = isGroupServer(notifyConfig.workerUrl);
  elements.cloudOpen.hidden = !state.cloud.enabled;
  if (!state.cloud.enabled) return;
  state.cloud.api = createCloudApi({ baseUrl: notifyConfig.workerUrl });
  state.cloud.data = readCloudState();
  renderCloudOpen();
  passkeySupport().then((support) => {
    state.cloud.support = support;
    renderCloudChoices();
  }).catch(() => {});

  elements.cloudOpen.addEventListener('click', () => openCloudDialog());
  document.querySelector('#close-cloud').addEventListener('click', () => elements.cloudDialog.close());
  closeDialogOnBackdrop(elements.cloudDialog);
  elements.cloudDialog.addEventListener('close', () => {
    // Código não confirmado e cópia trazida e não aplicada não ficam na memória.
    state.cloud.pendingCode = null;
    state.cloud.incoming = null;
    elements.cloudOpen.focus?.({ preventScroll: true });
  });
  elements.cloudChoosePasskey.addEventListener('click', () => runCloudAction(protectWithPasskey));
  elements.cloudChooseCode.addEventListener('click', () => showNewRecoveryCode());
  elements.cloudChooseRecover.addEventListener('click', () => setCloudView('recuperar'));
  elements.cloudCodeSaved.addEventListener('change', renderCloudBusy);
  elements.cloudCodeActivate.addEventListener('click', () => runCloudAction(protectWithCode));
  elements.cloudCodeBack.addEventListener('click', () => setCloudView(state.cloud.data.endereco ? 'ligado' : 'inicio'));
  elements.cloudCopy.addEventListener('click', copyRecoveryCode);
  elements.cloudSyncNow.addEventListener('click', () => runCloudAction(syncCloudNow));
  elements.cloudUnlock.addEventListener('click', () => runCloudAction(unlockCloud));
  elements.cloudShowCode.addEventListener('click', () => showSavedRecoveryCode());
  elements.cloudStop.addEventListener('click', () => setCloudView('parar'));
  elements.cloudStopConfirm.addEventListener('click', () => runCloudAction(stopCloud));
  elements.cloudRecoverPasskey.addEventListener('click', () => runCloudAction(recoverWithPasskey));
  elements.cloudCodeInput.addEventListener('input', formatRecoveryInput);
  elements.cloudRecover.addEventListener('submit', (event) => {
    event.preventDefault();
    runCloudAction(recoverWithCode);
  });
  elements.cloudApply.addEventListener('click', () => runCloudAction(applyCloudIncoming));
  elements.cloudDiscard.addEventListener('click', () => {
    state.cloud.incoming = null;
    setCloudView(state.cloud.data.endereco ? 'ligado' : 'inicio', { message: 'Nada mudou neste aparelho.' });
  });
  for (const back of document.querySelectorAll('[data-cloud-back]')) {
    back.addEventListener('click', () => setCloudView(state.cloud.data.endereco ? 'ligado' : 'inicio'));
  }
  elements.cloudDoneAction.addEventListener('click', () => elements.cloudDialog.close());
  elements.cloudCardAccept.addEventListener('click', () => {
    const mode = elements.cloudCard.dataset.mode;
    openCloudDialog();
    if (mode === 'recuperar') setCloudView('recuperar');
  });
  elements.cloudCardDismiss.addEventListener('click', () => {
    try {
      localStorage.setItem(CLOUD_CARD_KEY, JSON.stringify({ modo: elements.cloudCard.dataset.mode, em: Date.now() }));
    } catch {
      // Sem armazenamento: só esconde agora.
    }
    elements.cloudCard.hidden = true;
  });

  // Quando copiar: ao esconder ou fechar o app (o fim da leitura), ao voltar e quando a internet volta.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      syncCloud('saindo');
    } else {
      // O cartão do topo acompanha os dados (o "Já usava?" some depois que a pessoa começa a guardar coisas).
      renderCloudCard();
      syncCloud('voltar');
    }
  });
  window.addEventListener('pagehide', () => syncCloud('saindo'));
  window.addEventListener('online', () => syncCloud('internet'));
  // Outra aba ligou, desligou ou copiou: acompanha (sem gravar de novo).
  window.addEventListener('storage', (event) => {
    if (event.key !== CLOUD_STORAGE_KEY && event.key !== null) return;
    const before = state.cloud.data.endereco;
    state.cloud.data = readCloudState();
    if (state.cloud.data.endereco !== before) {
      state.cloud.key = null;
      state.cloud.keyFor = null;
      if (state.cloud.data.endereco) startCloudTimer();
      else stopCloudTimer();
    }
    renderCloudOpen();
    renderCloudCard();
    if (elements.cloudDialog.open && ['inicio', 'ligado'].includes(state.cloud.view)) {
      setCloudView(state.cloud.data.endereco ? 'ligado' : 'inicio');
    }
  });
}

/**
 * Depois da primeira carga (Bíblia, planos e grupo prontos): libera a cópia, mostra o cartão e faz a
 * primeira conferência. Antes disso nada é copiado (os planos ainda vazios iriam por cima da nuvem).
 * @returns {Promise<void>}
 */
async function startCloudSync() {
  if (!state.cloud.enabled) return;
  try {
    await Promise.all([state.plans.ready, state.group.ready]);
  } catch {
    // Falha ao ler planos ou grupo: continua com o que houver.
  }
  state.cloud.ready = true;
  renderCloudCard();
  // Instalado como aplicativo: pede ao navegador para não apagar os dados por falta de espaço.
  if (isRunningInstalled()) requestPersistentStorage();
  if (state.cloud.data.endereco) {
    startCloudTimer();
    syncCloud('abrir');
  }
}

/**
 * Liga a conferência de 10 em 10 minutos (só copia se algo mudou).
 * @returns {void}
 */
function startCloudTimer() {
  stopCloudTimer();
  state.cloud.timer = window.setInterval(() => {
    if (document.visibilityState === 'visible') syncCloud('relogio');
  }, CLOUD_SYNC_INTERVAL_MS);
}

/**
 * Desliga os relógios da cópia.
 * @returns {void}
 */
function stopCloudTimer() {
  window.clearInterval(state.cloud.timer);
  window.clearTimeout(state.cloud.retryTimer);
  state.cloud.timer = 0;
  state.cloud.retryTimer = 0;
}

/**
 * Tenta de novo depois do tempo que o servidor pediu (uma tentativa marcada por vez).
 * @param {number|null} seconds Segundos.
 * @returns {void}
 */
function scheduleCloudRetry(seconds) {
  window.clearTimeout(state.cloud.retryTimer);
  state.cloud.retryTimer = window.setTimeout(() => {
    state.cloud.retryTimer = 0;
    if (document.visibilityState === 'visible') syncCloud('relogio');
  }, Math.min(Math.max(Number(seconds) || 60, 1), 600) * 1000 + 500);
}

/**
 * A pessoa está no meio de algo (janela aberta, texto sendo digitado)? Então a mudança de outro
 * aparelho espera (aplicar recarrega o app).
 * @returns {boolean} true se ocupada.
 */
function isUserBusyForReload() {
  const open = [...document.querySelectorAll('dialog[open]')].some((dialog) => dialog !== elements.cloudDialog);
  const active = document.activeElement;
  const typing = Boolean(active && (active.tagName === 'TEXTAREA' || (active.tagName === 'INPUT' && active.type !== 'checkbox'))
    && active !== elements.cloudCodeInput);
  return open || typing || Boolean(state.listen?.active);
}

/**
 * Faz uma rodada da cópia (uma por vez). Falhas comuns (sem internet) ficam caladas e tentam de novo
 * depois; em "Copiar agora" (reason 'agora') o erro vai para a tela.
 * @param {'abrir'|'voltar'|'saindo'|'relogio'|'internet'|'agora'} reason Por que está copiando.
 * @returns {Promise<void>}
 */
function syncCloud(reason) {
  if (!state.cloud.enabled || !state.cloud.ready || !state.cloud.data.endereco) return Promise.resolve();
  if (state.cloud.syncing) {
    // "Copiar agora" espera a rodada atual e faz outra; os outros motivos aproveitam a que já está indo.
    return reason === 'agora' ? state.cloud.syncing.then(() => syncCloud(reason)) : state.cloud.syncing;
  }
  const run = runCloudSync(reason).catch((error) => {
    if (reason === 'agora') throw error;
    if (!(error instanceof CloudError)) console.warn('[cópia] Falha ao copiar para a nuvem.', error);
  }).finally(() => {
    state.cloud.syncing = null;
    renderCloudOpen();
    if (elements.cloudDialog.open && state.cloud.view === 'ligado') renderCloudStatus();
  });
  state.cloud.syncing = run;
  renderCloudOpen();
  if (elements.cloudDialog.open && state.cloud.view === 'ligado') renderCloudStatus();
  return run;
}

/**
 * Uma rodada: confere a versão da nuvem (quando é hora), traz a mudança de outro aparelho (quando dá)
 * e manda os dados se mudaram aqui.
 * @param {string} reason Motivo (veja syncCloud).
 * @returns {Promise<void>}
 */
async function runCloudSync(reason) {
  if (navigator.onLine === false) {
    if (reason === 'agora') throw new CloudError('Sem internet agora. A cópia sai sozinha quando a conexão voltar.', { motivo: 'rede' });
    return;
  }
  const key = await loadCloudKey();
  if (!key) {
    state.cloud.locked = true;
    if (reason === 'agora') throw new CloudError('Use a chave de acesso para este aparelho voltar a copiar.', { motivo: 'trancado' });
    return;
  }
  state.cloud.locked = false;
  const now = Date.now();
  const safeToApply = reason === 'agora' || ((reason === 'abrir' || reason === 'voltar') && !isUserBusyForReload());

  // 1. Outro aparelho mudou a cópia? (ao abrir no máximo a cada 6 horas; sempre em "Copiar agora")
  if (reason === 'agora' || state.cloud.pending || (reason !== 'saindo' && shouldCheckRemote(state.cloud.data, now))) {
    let remote;
    try {
      remote = await state.cloud.api.estado({ endereco: state.cloud.data.endereco });
    } catch (error) {
      if (error instanceof CloudError && error.motivo === 'sem-copia') {
        await cloudGone();
        return;
      }
      throw error;
    }
    updateCloudState({ conferidoEm: now });
    if (remote.versao > state.cloud.data.base) {
      state.cloud.pending = true;
      // Não dá para aplicar agora: espera abrir ou voltar ao app (sem mandar nada por cima).
      if (safeToApply) await pullCloud(key);
      return;
    }
    state.cloud.pending = false;
  }

  // 2. Algo mudou aqui desde a última cópia? Manda por cima.
  const backup = buildLocalBackup();
  const fingerprint = await copyFingerprint(backup);
  if (state.cloud.data.adotar) {
    // Primeira rodada depois de trazer a cópia: estes dados já são os da nuvem.
    updateCloudState({ hash: fingerprint, adotar: false });
    return;
  }
  if (!shouldSendCopy({ state: state.cloud.data, fingerprint, now, reason })) return;
  // Proteção contra apagar a nuvem por engano: um aparelho vazio só manda por cima em "Copiar agora".
  if (!hasUserData(backup) && reason !== 'agora') return;
  await pushCloud(key, backup, fingerprint, reason, safeToApply);
}

/**
 * Manda os dados por cima da cópia (base = versão que este aparelho conhece).
 * @param {CryptoKey} key Cadeado.
 * @param {object} backup Backup completo.
 * @param {string} fingerprint Impressão digital do backup.
 * @param {string} reason Motivo (veja syncCloud).
 * @param {boolean} safeToApply Dá para trazer a versão de outro aparelho agora?
 * @returns {Promise<void>}
 */
async function pushCloud(key, backup, fingerprint, reason, safeToApply) {
  const data = state.cloud.data;
  const dados = await sealCloudCopy(backup, key);
  try {
    // Fechando o app: "keepalive" deixa o pedido terminar depois que a página sai (até ~60 KB).
    const response = await state.cloud.api.guardar(
      { endereco: data.endereco, base: data.base, dados },
      { keepalive: reason === 'saindo' && dados.length <= CLOUD_KEEPALIVE_MAX_CHARS },
    );
    updateCloudState({ base: response.versao, hash: fingerprint, enviadoEm: Date.now(), aviso: null });
  } catch (error) {
    if (!(error instanceof CloudError)) throw error;
    if (error.motivo === 'conflito') {
      // Outro aparelho gravou antes: junta os dois (quando dá) e grava de novo na próxima rodada.
      state.cloud.pending = true;
      updateCloudState({ conferidoEm: null });
      if (safeToApply) await pullCloud(key);
      return;
    }
    if (error.motivo === 'sem-copia') {
      await cloudGone();
      return;
    }
    if (error.motivo === 'cedo-demais') {
      scheduleCloudRetry(error.esperar);
      if (reason === 'agora') {
        throw new CloudError(`A última cópia foi há menos de 1 minuto. A próxima sai sozinha em ${error.esperar ?? 60} segundos.`, { motivo: 'cedo-demais' });
      }
      return;
    }
    if (error.motivo === 'grande-demais') updateCloudState({ aviso: error.message });
    throw error;
  }
}

/**
 * Traz a cópia de outro aparelho: se nada mudou aqui, fica a da nuvem; se mudou, junta as duas.
 * Grava neste aparelho e recarrega com aviso. O estado da proteção só muda depois de gravar: se o app
 * for fechado no meio, a próxima rodada junta de novo (nada se perde).
 * @param {CryptoKey} key Cadeado.
 * @returns {Promise<void>}
 */
async function pullCloud(key) {
  const remote = await state.cloud.api.buscar({ endereco: state.cloud.data.endereco });
  const remoteBackup = await prepareBackup(await openCloudCopy(remote.dados, key));
  const raw = buildLocalBackup();
  const changedHere = (await copyFingerprint(raw)) !== state.cloud.data.hash;
  const merged = changedHere ? mergeBackups(await prepareBackup(raw), remoteBackup) : remoteBackup;
  await applyBackup(merged);
  // Sem mudança aqui: estes dados já são os da nuvem. Com mudança: a junção vai para a nuvem depois.
  updateCloudState({ base: remote.versao, hash: null, adotar: !changedHere, conferidoEm: Date.now(), ...(changedHere ? {} : { enviadoEm: remote.atualizado }) });
  state.cloud.pending = false;
  reloadWithNotice(changedHere
    ? 'Seus dados foram juntados com as mudanças feitas em outro aparelho.'
    : 'Seus dados foram atualizados com as mudanças feitas em outro aparelho.');
}

/**
 * A cópia não existe mais no servidor (apagada em outro aparelho, ou 2 anos sem uso): desliga aqui,
 * sem tocar nos dados, e avisa.
 * @returns {Promise<void>}
 */
async function cloudGone() {
  const message = 'A cópia na nuvem não existe mais: foi apagada em outro aparelho ou ficou 2 anos sem uso. Seus dados continuam aqui. Para voltar a proteger, toque em “Proteger meus dados”, no fim da página.';
  await forgetCloud({ aviso: message });
  showStatus(message);
  // Janela aberta na situação da proteção: volta às escolhas, já com o aviso (mostrado uma vez só).
  if (elements.cloudDialog.open && state.cloud.view !== 'inicio') {
    setCloudView('inicio', { message });
    updateCloudState({ aviso: null });
  }
}

/**
 * Esquece a proteção neste aparelho (os dados continuam).
 * @param {{aviso?: string|null}} [options] Aviso para mostrar na próxima vez que a janela abrir.
 * @returns {Promise<void>}
 */
async function forgetCloud({ aviso = null } = {}) {
  stopCloudTimer();
  state.cloud.key = null;
  state.cloud.keyFor = null;
  state.cloud.locked = false;
  state.cloud.pending = false;
  saveCloudState({ ...emptyCloudState(), aviso });
  await writeDbKey(CLOUD_KEY_DB_KEY, null);
  renderCloudOpen();
  renderCloudCard();
}

/**
 * Botão do rodapé: "Proteger meus dados" ou, com a proteção ligada, "Dados protegidos" com um visto.
 * @returns {void}
 */
function renderCloudOpen() {
  const on = Boolean(state.cloud.data.endereco);
  elements.cloudOpen.hidden = !state.cloud.enabled;
  elements.cloudOpen.textContent = on ? 'Dados protegidos' : 'Proteger meus dados';
  elements.cloudOpen.classList.toggle('is-on', on && !state.cloud.locked);
}

/**
 * Cartão do topo: "Já usava a Bíblia Viva? Recuperar" quando o app está vazio, ou "Proteja seus dados"
 * quando já há bastante coisa guardada sem proteção (no máximo a cada 30 dias, e depois do cartão de
 * instalar sair da tela).
 * @returns {void}
 */
function renderCloudCard() {
  let mode = null;
  if (state.cloud.enabled && state.cloud.ready && !state.cloud.data.endereco) {
    let dismissed = null;
    try {
      dismissed = JSON.parse(localStorage.getItem(CLOUD_CARD_KEY) || 'null');
    } catch {
      dismissed = null;
    }
    const backup = buildLocalBackup();
    if (!hasUserData(backup)) {
      if (dismissed?.modo !== 'recuperar') mode = 'recuperar';
    } else if (userDataWeight(backup) >= 5 && elements.installCard.hidden
      && !(dismissed?.modo === 'proteger' && Date.now() - Number(dismissed.em) < CLOUD_NUDGE_SNOOZE_MS)) {
      mode = 'proteger';
    }
  }
  elements.cloudCard.hidden = !mode;
  elements.cloudCard.dataset.mode = mode ?? '';
  if (mode === 'recuperar') {
    elements.cloudCardTitle.textContent = 'Já usava a Bíblia Viva?';
    elements.cloudCardText.textContent = 'Se protegeu seus dados e limpou o navegador ou trocou de celular, traga de volta favoritos, anotações e planos.';
    elements.cloudCardAccept.textContent = 'Recuperar';
  } else if (mode === 'proteger') {
    elements.cloudCardTitle.textContent = 'Proteja seus dados';
    elements.cloudCardText.textContent = 'Se o navegador for limpo, favoritos, anotações e planos somem. Guarde uma cópia trancada com a digital ou o rosto.';
    elements.cloudCardAccept.textContent = 'Proteger';
  }
}

/**
 * Mostra ou esconde as opções com chave de acesso conforme o navegador.
 * @returns {void}
 */
function renderCloudChoices() {
  const supported = state.cloud.support?.ok !== false;
  elements.cloudChoosePasskey.hidden = !supported;
  elements.cloudRecoverPasskey.hidden = !supported;
}

/**
 * Abre a janela: na situação da proteção (ligada) ou nas escolhas (desligada).
 * @returns {void}
 */
function openCloudDialog() {
  if (!elements.cloudDialog.open) elements.cloudDialog.showModal();
  const aviso = state.cloud.data.aviso;
  if (state.cloud.data.endereco) {
    setCloudView('ligado', aviso ? { message: aviso, error: true } : {});
  } else {
    setCloudView('inicio', aviso ? { message: aviso } : {});
    // O aviso de "cópia apagada" aparece uma vez só.
    if (aviso) updateCloudState({ aviso: null });
  }
}

/**
 * Mostra um passo da janela e acerta título, foco e botões.
 * @param {'inicio'|'codigo'|'ligado'|'recuperar'|'confirmar'|'parar'|'pronto'} view Passo.
 * @param {{message?: string, error?: boolean, title?: string, text?: string}} [options]
 *   message: aviso no topo; title/text: textos do passo "pronto".
 * @returns {void}
 */
function setCloudView(view, { message = '', error = false, title = '', text = '' } = {}) {
  state.cloud.view = view;
  const sections = {
    inicio: elements.cloudStart,
    codigo: elements.cloudCodeView,
    ligado: elements.cloudStatus,
    recuperar: elements.cloudRecover,
    confirmar: elements.cloudConfirm,
    parar: elements.cloudStopView,
    pronto: elements.cloudDone,
  };
  for (const section of Object.values(sections)) {
    section.hidden = section !== sections[view];
  }
  const titles = {
    inicio: 'Proteger meus dados',
    codigo: 'Seu código de recuperação',
    ligado: 'Cópia na nuvem',
    recuperar: 'Recuperar meus dados',
    confirmar: 'Confira a cópia',
    parar: 'Parar de proteger',
    pronto: 'Cópia na nuvem',
  };
  elements.cloudTitle.textContent = titles[view];
  showCloudMessage(message, error);
  renderCloudChoices();
  if (view === 'ligado') renderCloudStatus();
  if (view === 'recuperar') {
    elements.cloudCodeInput.value = '';
    showCloudInputError('');
  }
  if (view === 'pronto') {
    elements.cloudDoneTitle.textContent = title;
    elements.cloudDoneText.textContent = text;
  }
  // Foco no título do passo: quem usa leitor de tela ouve onde está.
  if (elements.cloudDialog.open) elements.cloudTitle.focus({ preventScroll: true });
  renderCloudBusy();
}

/**
 * Aviso no topo da janela (erro em vermelho).
 * @param {string} message Texto (vazio esconde).
 * @param {boolean} [error] É erro?
 * @returns {void}
 */
function showCloudMessage(message, error = false) {
  elements.cloudMessage.textContent = message;
  elements.cloudMessage.hidden = !message;
  elements.cloudMessage.classList.toggle('is-error', Boolean(message) && error);
}

/**
 * Erro do campo do código de recuperação (ligado ao campo para o leitor de tela).
 * @param {string} message Texto (vazio esconde).
 * @returns {void}
 */
function showCloudInputError(message) {
  elements.cloudCodeInputError.textContent = message;
  elements.cloudCodeInputError.hidden = !message;
  elements.cloudCodeInput.setAttribute('aria-invalid', String(Boolean(message)));
}

/**
 * Situação da proteção ligada: como protege, quando copiou e se precisa da chave de acesso.
 * @returns {void}
 */
function renderCloudStatus() {
  const data = state.cloud.data;
  const byPasskey = data.metodo === 'chave';
  const locked = state.cloud.locked && byPasskey;
  elements.cloudState.classList.toggle('is-warning', locked);
  elements.cloudStateTitle.textContent = locked ? 'A cópia está parada neste aparelho' : 'Seus dados estão protegidos';
  elements.cloudStateMethod.textContent = byPasskey
    ? 'Com a chave de acesso do celular (digital, rosto ou PIN da tela).'
    : 'Com o código de recuperação.';
  let when = 'A primeira cópia sai assim que houver internet.';
  if (state.cloud.syncing) when = 'Copiando agora…';
  else if (data.enviadoEm) when = `Última cópia: ${describeCopyAge(data.enviadoEm, Date.now())}.`;
  elements.cloudStateWhen.textContent = when;
  elements.cloudUnlockHelp.hidden = !locked;
  elements.cloudUnlock.hidden = !locked;
  elements.cloudSyncNow.hidden = locked;
  elements.cloudShowCode.hidden = data.metodo !== 'codigo' || !data.codigo;
  elements.cloudFactRecover.textContent = byPasskey
    ? 'Para recuperar em outro aparelho: no fim da página, toque em “Proteger meus dados”, depois em “Recuperar meus dados”, e use a digital ou o rosto. Num celular novo, entre antes na mesma conta Google ou iCloud.'
    : 'Para recuperar em outro aparelho: no fim da página, toque em “Proteger meus dados”, depois em “Recuperar meus dados”, e digite o código.';
}

/**
 * Trava os botões durante uma ação e mostra o que está acontecendo.
 * @returns {void}
 */
function renderCloudBusy() {
  const busy = state.cloud.busy;
  for (const button of [
    elements.cloudChoosePasskey, elements.cloudChooseCode, elements.cloudChooseRecover, elements.cloudSyncNow,
    elements.cloudUnlock, elements.cloudStop, elements.cloudStopConfirm, elements.cloudRecoverPasskey,
    elements.cloudRecoverCode, elements.cloudApply, elements.cloudDiscard, elements.cloudDoneAction, elements.cloudCodeBack,
  ]) {
    button.disabled = busy;
  }
  elements.cloudCodeActivate.disabled = busy || !elements.cloudCodeSaved.checked;
  elements.cloudCodeInput.readOnly = busy;
  elements.cloudDialog.setAttribute('aria-busy', String(busy));
  const view = state.cloud.view;
  elements.cloudSyncNow.textContent = busy && view === 'ligado' ? 'Copiando…' : 'Copiar agora';
  elements.cloudCodeActivate.textContent = busy && view === 'codigo' ? 'Ligando…' : 'Ligar a proteção';
  elements.cloudRecoverCode.textContent = busy && view === 'recuperar' ? 'Buscando a cópia…' : 'Recuperar com o código';
  elements.cloudApply.textContent = busy && view === 'confirmar'
    ? 'Trazendo…'
    : (state.cloud.incoming?.local ? 'Juntar com este aparelho' : 'Trazer para este aparelho');
  elements.cloudStopConfirm.textContent = busy && view === 'parar' ? 'Apagando…' : 'Apagar a cópia e parar';
}

/**
 * Roda uma ação com os botões travados; erro vira aviso amigável na janela.
 * @param {() => Promise<void>} action Ação.
 * @returns {Promise<void>}
 */
async function runCloudAction(action) {
  if (state.cloud.busy) return;
  state.cloud.busy = true;
  renderCloudBusy();
  try {
    await action();
  } catch (error) {
    if (!(error instanceof CloudError)) console.error('[cópia] Falha na cópia na nuvem.', error);
    const message = cloudErrorMessage(error);
    if (state.cloud.view === 'recuperar' && error instanceof CloudError && ['sem-copia', 'corrompido'].includes(error.motivo)
      && document.activeElement !== elements.cloudRecoverPasskey) {
      showCloudInputError(message);
      elements.cloudCodeInput.focus();
    } else {
      // "Espere 1 minuto" não é erro: é só aviso.
      showCloudMessage(message, !(error instanceof CloudError && error.motivo === 'cedo-demais'));
    }
  } finally {
    state.cloud.busy = false;
    renderCloudBusy();
  }
}

/**
 * Mensagem para a pessoa a partir do erro.
 * @param {unknown} error Erro.
 * @returns {string} Mensagem.
 */
function cloudErrorMessage(error) {
  if (error instanceof CloudError) {
    if (error.motivo === 'muitas-copias') {
      return `Muitas cópias criadas desta internet. Espere ${describeWait(error.esperar ?? 3600)} e tente de novo.`;
    }
    if (error.motivo === 'corrompido') {
      return 'Não deu para abrir a cópia. Confira se é a mesma chave de acesso ou o mesmo código usado para proteger.';
    }
    return error.message;
  }
  if (error instanceof TypeError || error instanceof SyntaxError) {
    // Cópia recusada pela conferência (versão diferente do app, dado estragado).
    return `A cópia não pôde ser usada: ${error.message}`;
  }
  if (error instanceof DOMException) {
    return 'O navegador não deixou gravar os dados. Confira o espaço do aparelho e tente de novo.';
  }
  return 'Algo deu errado. Tente de novo.';
}

/**
 * Confere internet e Bíblia carregada antes de falar com a nuvem.
 * @returns {void}
 */
function assertCloudReady() {
  if (navigator.onLine === false) throw new CloudError('Sem internet agora. Conecte e tente de novo.', { motivo: 'rede' });
  if (!state.books.length) throw new CloudError('A Bíblia ainda está carregando. Espere um instante e tente de novo.', { motivo: 'carregando' });
}

/**
 * Proteger com a chave de acesso: cria a chave (digital, rosto ou PIN) e liga a proteção.
 * Sem suporte a PRF neste aparelho: avisa e deixa só o código.
 * @returns {Promise<void>}
 */
async function protectWithPasskey() {
  assertCloudReady();
  let created;
  try {
    created = await createPasskeySecret();
  } catch (error) {
    if (error instanceof CloudError && ['sem-prf', 'sem-suporte'].includes(error.motivo)) {
      state.cloud.support = { ...(state.cloud.support ?? {}), ok: false };
      renderCloudChoices();
    }
    throw error;
  }
  await activateCloud({ metodo: 'chave', secret: created.secret, credencial: created.credencial });
}

/**
 * Proteger com código: sorteia um código novo e mostra para a pessoa anotar.
 * @returns {void}
 */
function showNewRecoveryCode() {
  state.cloud.pendingCode = generateRecoveryCode();
  state.cloud.codeMode = 'novo';
  renderRecoveryCode(state.cloud.pendingCode);
  setCloudView('codigo');
}

/**
 * "Ver o código de recuperação" com a proteção ligada.
 * @returns {void}
 */
function showSavedRecoveryCode() {
  const code = state.cloud.data.codigo;
  if (!code) return;
  state.cloud.codeMode = 'ver';
  renderRecoveryCode(code);
  setCloudView('codigo');
}

/**
 * Escreve o código grande (soletrado para leitores de tela) e ajusta o passo para "novo" ou "ver".
 * @param {string} code Código.
 * @returns {void}
 */
function renderRecoveryCode(code) {
  const viewing = state.cloud.codeMode === 'ver';
  elements.cloudCode.textContent = formatRecoveryCode(code);
  elements.cloudCode.setAttribute('aria-label', `Código: ${[...code].join(' ')}`);
  elements.cloudCodeLabel.textContent = viewing ? 'Seu código de recuperação:' : 'Anote este código e guarde em lugar seguro:';
  elements.cloudCopy.textContent = 'Copiar código';
  elements.cloudCodeSaved.checked = false;
  elements.cloudCodeCheck.hidden = viewing;
  elements.cloudCodeActivate.hidden = viewing;
}

/**
 * Copia o código (com os traços) para colar no gerenciador de senhas.
 * @returns {Promise<void>}
 */
async function copyRecoveryCode() {
  const code = state.cloud.codeMode === 'ver' ? state.cloud.data.codigo : state.cloud.pendingCode;
  if (!code) return;
  try {
    await navigator.clipboard.writeText(formatRecoveryCode(code));
    elements.cloudCopy.textContent = 'Copiado!';
    announce('Código copiado.');
  } catch {
    elements.cloudCopy.textContent = 'Não deu para copiar';
  }
  window.setTimeout(() => {
    if (state.cloud.view === 'codigo') elements.cloudCopy.textContent = 'Copiar código';
  }, 2500);
}

/**
 * Liga a proteção com o código mostrado (depois de "Anotei o código").
 * @returns {Promise<void>}
 */
async function protectWithCode() {
  const code = state.cloud.pendingCode;
  if (!code || !elements.cloudCodeSaved.checked) return;
  assertCloudReady();
  await activateCloud({ metodo: 'codigo', secret: await secretFromCode(code), codigo: code });
}

/**
 * Liga a proteção: tira endereço e cadeado do segredo, tranca os dados e cria a cópia no servidor.
 * Se já houver cópia nesse endereço (a mesma chave usada antes), mostra para juntar.
 * @param {{metodo: 'chave'|'codigo', secret: Uint8Array, credencial?: string|null, codigo?: string|null}} options Como protege.
 * @returns {Promise<void>}
 */
async function activateCloud({ metodo, secret, credencial = null, codigo = null }) {
  const { endereco, keyBytes } = await deriveCloudKeys(secret);
  const key = await importCloudKey(keyBytes);
  const backup = buildLocalBackup();
  const fingerprint = await copyFingerprint(backup);
  const dados = await sealCloudCopy(backup, key);
  let response;
  try {
    response = await state.cloud.api.guardar({ endereco, base: 0, dados });
  } catch (error) {
    if (error instanceof CloudError && error.motivo === 'conflito') {
      await showCloudIncoming({ metodo, endereco, keyBytes, credencial, codigo });
      return;
    }
    throw error;
  }
  const raw = await storeCloudKey(endereco, keyBytes);
  const now = Date.now();
  saveCloudState({
    ...emptyCloudState(),
    metodo,
    endereco,
    credencial,
    codigo,
    chave: raw,
    base: response.versao,
    hash: fingerprint,
    enviadoEm: now,
    conferidoEm: now,
    ativadoEm: now,
  });
  state.cloud.pendingCode = null;
  requestPersistentStorage();
  startCloudTimer();
  renderCloudOpen();
  renderCloudCard();
  setCloudView('pronto', {
    title: 'Pronto! Seus dados estão protegidos.',
    text: metodo === 'chave'
      ? 'A cópia fica atualizada sozinha. Se perder os dados, toque em “Proteger meus dados”, no fim da página, depois em “Recuperar meus dados”, e use a digital ou o rosto. A cópia é apagada se ficar 2 anos sem você abrir o app.'
      : 'A cópia fica atualizada sozinha. Se perder os dados, toque em “Proteger meus dados”, no fim da página, depois em “Recuperar meus dados”, e digite o código. A cópia é apagada se ficar 2 anos sem você abrir o app.',
  });
  announce('Proteção ligada.');
}

/**
 * Recuperar com a chave de acesso (a pessoa escolhe a chave da Bíblia Viva).
 * @returns {Promise<void>}
 */
async function recoverWithPasskey() {
  assertCloudReady();
  const { credencial, secret } = await getPasskeySecret();
  const { endereco, keyBytes } = await deriveCloudKeys(secret);
  await showCloudIncoming({ metodo: 'chave', endereco, keyBytes, credencial });
}

/**
 * Recuperar com o código digitado.
 * @returns {Promise<void>}
 */
async function recoverWithCode() {
  const typed = normalizeRecoveryCode(elements.cloudCodeInput.value);
  if (!typed.ok) {
    showCloudInputError(recoveryCodeMessage(typed));
    elements.cloudCodeInput.focus();
    return;
  }
  assertCloudReady();
  const { endereco, keyBytes } = await deriveCloudKeys(await secretFromCode(typed.code));
  await showCloudIncoming({ metodo: 'codigo', endereco, keyBytes, codigo: typed.code });
}

/**
 * Busca a cópia, abre, confere e mostra o resumo para confirmar (juntando se este aparelho tem dados).
 * @param {{metodo: string, endereco: string, keyBytes: Uint8Array, credencial?: string|null, codigo?: string|null}} found Cópia achada.
 * @returns {Promise<void>}
 */
async function showCloudIncoming({ metodo, endereco, keyBytes, credencial = null, codigo = null }) {
  let remote;
  try {
    remote = await state.cloud.api.buscar({ endereco });
  } catch (error) {
    if (error instanceof CloudError && error.motivo === 'sem-copia') {
      throw new CloudError(metodo === 'chave'
        ? 'Não há cópia guardada para esta chave de acesso. Ela pode ter sido apagada (2 anos sem uso ou “Parar de proteger”).'
        : 'Não há cópia guardada para este código. Confira as letras: a cópia pode ter sido apagada (2 anos sem uso ou “Parar de proteger”).', { motivo: 'sem-copia' });
    }
    throw error;
  }
  const backup = await prepareBackup(await openCloudCopy(remote.dados, await importCloudKey(keyBytes)));
  let local = null;
  try {
    local = await prepareBackup(buildLocalBackup());
  } catch {
    local = null;
  }
  state.cloud.incoming = {
    metodo, endereco, keyBytes, credencial, codigo, versao: remote.versao, atualizado: remote.atualizado, backup,
    local: local && hasUserData(local) ? local : null,
  };
  const lines = describeTransfer(backup, { planTitle: (planId) => findPlan(state.plans.list, planId)?.title ?? null });
  elements.cloudConfirmList.replaceChildren(...(lines.length ? lines : ['A cópia ainda não tinha nada guardado.']).map((line) => {
    const item = document.createElement('li');
    item.textContent = line;
    return item;
  }));
  elements.cloudConfirmLabel.textContent = `Sua cópia na nuvem (atualizada ${describeCopyAge(remote.atualizado, Date.now())}) tem:`;
  elements.cloudMerge.hidden = !state.cloud.incoming.local;
  setCloudView('confirmar');
}

/**
 * Grava a cópia trazida (juntando com os dados daqui, se houver), deixa a proteção ligada neste
 * aparelho e recarrega com aviso.
 * @returns {Promise<void>}
 */
async function applyCloudIncoming() {
  const incoming = state.cloud.incoming;
  if (!incoming) {
    setCloudView('recuperar');
    return;
  }
  const merged = incoming.local ? mergeBackups(incoming.local, incoming.backup) : incoming.backup;
  await applyBackup(merged);
  const raw = await storeCloudKey(incoming.endereco, incoming.keyBytes);
  const now = Date.now();
  // Juntou com dados daqui: a junção vai para a nuvem na primeira rodada depois de recarregar.
  saveCloudState({
    ...emptyCloudState(),
    metodo: incoming.metodo,
    endereco: incoming.endereco,
    credencial: incoming.credencial,
    codigo: incoming.codigo,
    chave: raw,
    base: incoming.versao,
    adotar: !incoming.local,
    enviadoEm: incoming.local ? null : incoming.atualizado,
    conferidoEm: now,
    ativadoEm: now,
  });
  state.cloud.incoming = null;
  requestPersistentStorage();
  const notify = merged.preferences?.notifyTime
    ? ` Para receber o lembrete das ${formatNotifyTime(merged.preferences.notifyTime)} aqui, ligue a notificação neste aparelho.`
    : '';
  reloadWithNotice(incoming.local
    ? `Pronto! Seus dados foram juntados com os da cópia na nuvem, e a proteção continua ligada.${notify}`
    : `Pronto! Seus dados voltaram, e a proteção continua ligada neste aparelho.${notify}`);
}

/**
 * Enquanto a pessoa digita o código: maiúsculas e um traço a cada 4 letras.
 * @param {InputEvent} event Evento.
 * @returns {void}
 */
function formatRecoveryInput(event) {
  showCloudInputError('');
  if (event.inputType?.startsWith('delete')) return;
  const clean = elements.cloudCodeInput.value.toUpperCase().replace(/[\s.\-–—_]/g, '').slice(0, 16);
  elements.cloudCodeInput.value = clean.match(/.{1,4}/g)?.join('-') ?? '';
}

/**
 * "Copiar agora": confere a nuvem e manda os dados mesmo sem mudança.
 * @returns {Promise<void>}
 */
async function syncCloudNow() {
  await syncCloud('agora');
  // A cópia não existia mais (cloudGone já mostrou o aviso) ou o app recarregou com a versão de outro aparelho.
  if (!state.cloud.data.endereco || state.cloud.view !== 'ligado') return;
  setCloudView('ligado', { message: 'Cópia feita agora.' });
}

/**
 * Chave de acesso de novo (o cadeado sumiu deste aparelho): confere que é a mesma cópia e volta a copiar.
 * @returns {Promise<void>}
 */
async function unlockCloud() {
  assertCloudReady();
  const data = state.cloud.data;
  const { secret } = await getPasskeySecret({ credencial: data.credencial });
  const { endereco, keyBytes } = await deriveCloudKeys(secret);
  if (endereco !== data.endereco) {
    throw new CloudError('Essa chave de acesso é de outra cópia. Use a mesma chave usada para proteger.', { motivo: 'outra-chave' });
  }
  const raw = await storeCloudKey(endereco, keyBytes);
  if (raw) updateCloudState({ chave: raw });
  await syncCloudNow();
}

/**
 * "Parar de proteger": apaga a cópia no servidor e esquece a proteção (os dados continuam aqui).
 * A chave de acesso que sobrou no gerenciador é marcada como sem uso (quando o navegador deixa).
 * @returns {Promise<void>}
 */
async function stopCloud() {
  if (navigator.onLine === false) throw new CloudError('Sem internet agora. Conecte e tente de novo.', { motivo: 'rede' });
  const data = state.cloud.data;
  await state.cloud.api.apagar({ endereco: data.endereco });
  if (data.metodo === 'chave' && data.credencial) {
    try {
      await window.PublicKeyCredential?.signalUnknownCredential?.({ rpId: window.location.hostname, credentialId: data.credencial });
    } catch {
      // Sem esse recurso: a chave sem uso fica no gerenciador, sem atrapalhar.
    }
  }
  await forgetCloud();
  setCloudView('pronto', {
    title: 'A cópia foi apagada do servidor.',
    text: 'Seus dados continuam neste aparelho. Para voltar a proteger, toque em “Proteger meus dados” quando quiser.',
  });
}

/* ===================== Modo simples ===================== */

/**
 * Aplica o modo na página (atributo data-simple no <html>, que o CSS usa) e nos controles.
 * Não redesenha nada: quem chama decide (veja setSimpleMode).
 * @param {boolean} enabled Modo simples ligado?
 * @returns {void}
 */
function applySimpleMode(enabled) {
  state.simpleMode = enabled;
  // Mesmo atributo que o src/theme-boot.js põe antes do CSS.
  if (enabled) {
    document.documentElement.dataset.simple = SIMPLE_MODE_ON;
  } else {
    delete document.documentElement.dataset.simple;
  }
  elements.simpleModeSwitch.setAttribute('aria-checked', String(enabled));
  elements.simpleModeState.textContent = enabled ? 'Ligado' : 'Desligado';
  elements.simpleModeFooter.textContent = enabled ? 'Sair do modo simples' : 'Usar o modo simples';
  elements.simpleModeFooter.setAttribute('aria-pressed', String(enabled));
}

/**
 * Liga ou desliga o modo simples, guarda a escolha e redesenha o que muda, sem a pessoa perder
 * o versículo que estava lendo. Nada é apagado: favoritos, marcas, anotações, plano, ofensiva e a
 * escolha "Texto/Conversa" continuam guardados e voltam ao desligar.
 * @param {boolean} enabled Novo estado.
 * @param {{save?: boolean}} [options] save: guarda neste navegador (false quando veio de outra aba).
 * @returns {void}
 */
function setSimpleMode(enabled, { save = true } = {}) {
  if (enabled === state.simpleMode) {
    return;
  }
  if (save) {
    try {
      localStorage.setItem(SIMPLE_MODE_STORAGE_KEY, simpleModeValue(enabled));
    } catch (error) {
      // Sem armazenamento, o modo vale só nesta visita.
      console.warn('[modo simples] Não foi possível salvar a escolha.', error);
    }
  }
  closeHighlightPalette();
  state.openVerseKey = null;
  state.chatSelectedVerse = null;
  if (enabled) {
    // O caminho das passagens ligadas e o mapa da leitura não existem no modo simples.
    state.crossRefTrail = null;
    // Os estudos são da IA, que some no modo simples: a página volta para a aba dos favoritos.
    if (state.savedTab === 'estudos') setSavedTab('favoritos');
    if (state.activeView === 'progress') {
      activateView('reader');
    }
  }
  keepReadingPosition(() => {
    applySimpleMode(enabled);
    if (state.currentVerses.length > 0 || state.globalSearch) {
      renderChapter();
    } else {
      renderAskDock();
    }
  });
  // Outras listas com versículos: os botões das linhas mudam com o modo.
  if (state.activeView === 'topics') renderTopicResults();
  if (state.activeView === 'favorites') renderHighlights();
  announce(enabled
    ? 'Modo simples ligado. Toque em um versículo para favoritar, marcar ou compartilhar.'
    : 'Modo simples desligado. Todos os recursos voltaram.');
}

/**
 * Liga a chave do modo simples (painel "Aa") e o botão do rodapé; aplica a escolha salva
 * (a primeira vez já veio do src/theme-boot.js) e acompanha outras abas.
 * @returns {void}
 */
function initializeSimpleMode() {
  let saved = null;
  try {
    saved = localStorage.getItem(SIMPLE_MODE_STORAGE_KEY);
  } catch {
    saved = null;
  }
  applySimpleMode(resolveSimpleMode(saved));
  elements.simpleModeSwitch.addEventListener('click', () => setSimpleMode(!state.simpleMode));
  elements.simpleModeFooter.addEventListener('click', () => setSimpleMode(!state.simpleMode));
  window.addEventListener('storage', (event) => {
    if (event.key !== SIMPLE_MODE_STORAGE_KEY && event.key !== null) {
      return;
    }
    setSimpleMode(resolveSimpleMode(event.newValue), { save: false });
  });
}

/**
 * Eventos da página "Favoritos" (abas, filtro de cor, ordem, "Mostrar mais") e da paleta
 * do marca-texto (tocar fora fecha).
 * @returns {void}
 */
function bindHighlightEvents() {
  elements.savedTabFavorites.addEventListener('click', () => setSavedTab('favoritos'));
  elements.savedTabHighlights.addEventListener('click', () => setSavedTab('marcados'));
  elements.savedTabStudies.addEventListener('click', () => setSavedTab('estudos'));
  elements.studiesSearch.addEventListener('input', () => {
    state.removedStudy = null;
    renderStudies();
  });
  elements.highlightFilters.addEventListener('click', (event) => {
    const chip = event.target.closest('.highlight-filter');
    if (!chip || chip.dataset.filter === state.highlightFilter) return;
    closeHighlightPalette();
    state.highlightFilter = chip.dataset.filter;
    state.highlightLimit = HIGHLIGHTS_PAGE_SIZE;
    renderHighlights();
    // A lista mudou: o foco continua no filtro escolhido (os botões foram recriados).
    elements.highlightFilters.querySelector(`[data-filter="${state.highlightFilter}"]`)?.focus({ preventScroll: true });
  });
  elements.highlightSort.addEventListener('change', () => {
    closeHighlightPalette();
    state.highlightSort = elements.highlightSort.value === 'biblia' ? 'biblia' : 'recentes';
    state.highlightLimit = HIGHLIGHTS_PAGE_SIZE;
    renderHighlights();
  });
  elements.highlightsMore.addEventListener('click', () => {
    // O foco vai para o primeiro cartão novo (o botão some quando não há mais).
    const before = elements.highlightsList.children.length;
    state.highlightLimit += HIGHLIGHTS_PAGE_SIZE;
    renderHighlights();
    elements.highlightsList.children[before]?.querySelector('.reference-link')?.focus();
  });
  // Tocar fora da paleta (e fora do botão que a abriu) fecha.
  document.addEventListener('click', (event) => {
    const open = state.highlightPalette;
    if (open && !open.palette.contains(event.target) && !open.button.contains(event.target)) {
      closeHighlightPalette();
    }
  });
}

/**
 * Lê a escolha de tema salva neste navegador ("light", "dark" ou nada).
 * @returns {string|null} Valor salvo, ou null se não houver ou o armazenamento estiver bloqueado.
 */
function readSavedTheme() {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY);
  } catch {
    return null;
  }
}

/**
 * Aplica o tema na página: atributo data-theme no <html> (o CSS faz o resto),
 * cor da barra do navegador no celular e estado do botão lua/sol.
 * @param {'light'|'dark'} theme Tema a aplicar.
 * @returns {void}
 */
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  elements.themeColorMeta?.setAttribute('content', THEME_COLORS[theme]);
  const dark = theme === 'dark';
  // aria-pressed="true" avisa leitores de tela que o modo noturno está ligado.
  elements.themeToggle.setAttribute('aria-pressed', String(dark));
  elements.themeToggle.title = dark ? 'Voltar ao modo claro' : 'Ativar modo noturno';
}

/**
 * Liga o modo noturno: aplica o tema atual, o botão lua/sol e o acompanhamento do sistema.
 * O primeiro tema já foi aplicado por src/theme-boot.js antes do CSS; aqui só sincroniza o botão.
 * @returns {void}
 */
function initializeTheme() {
  // Modo escuro do sistema (no celular, pode mudar sozinho ao anoitecer).
  const systemDark = typeof globalThis.matchMedia === 'function'
    ? globalThis.matchMedia('(prefers-color-scheme: dark)')
    : null;
  const currentTheme = () => resolveTheme(readSavedTheme(), Boolean(systemDark?.matches));
  applyTheme(currentTheme());

  // Tocar no botão troca o tema e guarda a escolha da pessoa.
  elements.themeToggle.addEventListener('click', () => {
    const theme = nextTheme(document.documentElement.dataset.theme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch (error) {
      // Sem armazenamento, o tema muda só nesta visita.
      console.warn('[theme] Não foi possível salvar a escolha de tema.', error);
    }
    applyTheme(theme);
  });

  // Enquanto não houver escolha salva, acompanha o sistema quando ele muda.
  systemDark?.addEventListener?.('change', () => {
    if (!readSavedTheme()) {
      applyTheme(currentTheme());
    }
  });

  // Mantém abas abertas ao mesmo tempo com o mesmo tema.
  window.addEventListener('storage', (event) => {
    if (event.key === THEME_STORAGE_KEY || event.key === null) {
      applyTheme(currentTheme());
    }
  });
}

/**
 * Registra os eventos de navegação, leitura, busca e anotações.
 * @returns {void}
 */
function bindEvents() {
  renderTopicChoices();
  // Ofensiva: abrir e fechar a janela de detalhes.
  elements.streakButton.addEventListener('click', () => {
    refreshStreak();
    if (!elements.streakDialog.open) {
      elements.streakDialog.showModal();
    }
  });
  document.querySelector('#close-streak').addEventListener('click', () => elements.streakDialog.close());
  // Atalho da janela da ofensiva para o mapa da leitura.
  elements.streakMap.addEventListener('click', () => {
    elements.streakDialog.close();
    activateView('progress');
    window.scrollTo({ top: 0, behavior: 'auto' });
  });
  elements.readNoticeNext.addEventListener('click', async () => {
    const target = state.readNoticeTarget;
    if (target && await loadChapter(target.bookId, target.chapter)) {
      // O botão some junto com o aviso: o foco vai para o título do capítulo novo.
      elements.chapterTitle.setAttribute('tabindex', '-1');
      elements.chapterTitle.focus({ preventScroll: true });
    }
  });
  elements.streakDialog.addEventListener('click', (event) => {
    // Tocar fora da janela (no fundo escurecido) também fecha.
    if (event.target !== elements.streakDialog) {
      return;
    }
    const box = elements.streakDialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) {
      elements.streakDialog.close();
    }
  });
  // "Como você está hoje?": botões de emoção e janela de acolhimento.
  renderMoodChoices();
  elements.moodPrayerListen.addEventListener('click', () => {
    if (state.moodEmotion && state.moodPrayer) {
      toggleSpeech(`prayer:${state.moodEmotion.id}`, state.moodPrayer.join(' '), elements.moodPrayerListen, 'a oração', 'Ouvir oração');
    }
  });
  // Troca os versículos sem fechar a janela (próximas "cartas" do baralho da emoção).
  elements.moodMore.addEventListener('click', () => {
    if (state.moodEmotion) {
      showMoodVerses(state.moodEmotion, { fromButton: true });
    }
  });
  document.querySelector('#close-mood').addEventListener('click', closeMoodSheet);
  // Tocar fora da janela (no fundo escurecido) também fecha, como em um bottom sheet comum.
  elements.moodSheet.addEventListener('click', (event) => {
    if (event.target !== elements.moodSheet) {
      return;
    }
    const box = elements.moodSheet.getBoundingClientRect();
    const outside = event.clientX < box.left || event.clientX > box.right
      || event.clientY < box.top || event.clientY > box.bottom;
    if (outside) {
      closeMoodSheet();
    }
  });
  // Vale para ×, Esc e toque fora: para a voz e descarta carregamentos atrasados.
  elements.moodSheet.addEventListener('close', () => {
    state.moodVersion += 1;
    stopSpeaking();
  });
  // Não deixa a voz falando depois que a pessoa sai da página.
  window.addEventListener('pagehide', stopSpeaking);
  elements.studyChapter.addEventListener('click', () => {
    if (!state.currentVerses.length || state.globalSearch) return;
    openStudy({
      bookName: getBookName(state.currentBookId),
      chapter: state.currentChapter,
      currentVerses: state.currentVerses.map(({ number, text }) => ({ number, text })),
      ...versionField(state.version),
    });
  });
  elements.dailyStudy.addEventListener('click', () => {
    if (state.dailyVerse) openPassageStudy(state.dailyVerse);
  });
  elements.studyConsent.addEventListener('change', () => {
    elements.generateStudy.disabled = !elements.studyConsent.checked;
  });
  elements.generateStudy.addEventListener('click', generateStudy);
  // Ajustar: culto e minutos da mini pregação.
  buildStudyChoices();
  elements.studyAdjust.addEventListener('change', readStudyChoice);
  document.querySelector('#close-study').addEventListener('click', closeStudy);
  elements.cancelStudy.addEventListener('click', cancelStudy);
  // Estudo pronto: enviar, copiar e a janela de envio.
  elements.sendStudy.addEventListener('click', () => {
    if (state.studyOpen) openStudyShare(state.studyOpen.item);
  });
  elements.copyStudy.addEventListener('click', copyOpenStudy);
  elements.studyShareOptions.addEventListener('change', renderStudyShare);
  elements.studyShareSend.addEventListener('click', sendStudy);
  document.querySelector('#close-study-share').addEventListener('click', () => elements.studyShareDialog.close());
  elements.studyShareDialog.addEventListener('close', () => {
    // Descarta a imagem e um cartão que ainda esteja sendo desenhado.
    state.studyImageVersion += 1;
    state.studyShare = null;
    elements.studySharePreview.removeAttribute('src');
    releaseStudyImage();
  });
  // Passagens ligadas: painel (×, Esc e toque fora), "Ver mais", estudo e barra de volta.
  elements.closeLinks.addEventListener('click', closeCrossRefs);
  elements.linksDialog.addEventListener('close', () => {
    state.crossRefVersion += 1;
  });
  elements.linksDialog.addEventListener('click', (event) => {
    if (event.target !== elements.linksDialog) return;
    const box = elements.linksDialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) {
      closeCrossRefs();
    }
  });
  elements.linksMore.addEventListener('click', () => {
    if (!state.crossRefPanel) return;
    state.crossRefPanel.expanded = true;
    renderCrossRefPanel();
    // Leva o foco para a primeira passagem nova.
    elements.linksList.children[CROSS_REFS_PREVIEW]?.querySelector('button')?.focus();
  });
  elements.linksStudyButton.addEventListener('click', () => {
    const target = state.crossRefPanel?.target;
    if (!target) return;
    closeCrossRefs();
    openStudy(target);
  });
  elements.crossRefBack.addEventListener('click', () => leaveCrossRefTrail({ goBack: true }));
  elements.crossRefClose.addEventListener('click', () => leaveCrossRefTrail({ goBack: false }));
  elements.crossRefList.addEventListener('click', () => {
    const trail = state.crossRefTrail;
    if (trail) openCrossRefs(trail.origin, { filter: trail.filter });
  });
  elements.crossRefNext.addEventListener('click', () => {
    const trail = state.crossRefTrail;
    if (trail) goToCrossRef(trail.index + 1);
  });
  elements.studyDialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    closeStudy();
  });
  elements.dailyRead.addEventListener('click', () => {
    if (state.dailyVerse) openDailyChapter(state.dailyVerse);
  });
  elements.dailyFavorite.addEventListener('click', () => {
    if (state.dailyVerse) toggleFavoritePassage(state.dailyVerse);
  });
  elements.dailyShare.addEventListener('click', () => {
    if (state.dailyVerse) {
      const dailySharedAt = new Date();
      shareVerse({ ...state.dailyVerse, dailySharedAt });
    }
  });
  window.addEventListener('storage', (event) => {
    // Momento feito em outra aba: o cartão acompanha.
    if (event.key === MOMENT_STORAGE_KEY || event.key === null) renderMomentCard();
  });
  window.addEventListener('focus', () => {
    updateDailyVerse();
    loadDailyVerses();
  });
  window.addEventListener('pageshow', updateDailyVerse);
  document.addEventListener('visibilitychange', () => {
    // Trocou de aplicativo no meio da anotação: guarda o que já foi escrito.
    if (document.hidden && elements.momentDialog.open) saveMomentNote();
    if (!document.hidden) {
      updateDailyVerse();
      refreshStreak({ announce: true });
      maybeCountChapterReading();
    }
  });
  for (const button of document.querySelectorAll('.nav-item')) {
    button.addEventListener('click', () => openViewFromMenu(button.dataset.view));
  }
  elements.topicLoadMore.addEventListener('click', loadMoreTopicResults);

  elements.bookSelect.addEventListener('change', async () => {
    await loadChapter(elements.bookSelect.value, null);
  });

  elements.chapterSelect.addEventListener('change', () => {
    loadChapter(state.currentBookId, Number(elements.chapterSelect.value));
  });

  elements.previous.addEventListener('click', () => moveChapter(-1));
  elements.next.addEventListener('click', () => moveChapter(1));
  elements.previousBottom.addEventListener('click', async () => {
    if (await moveChapter(-1)) elements.readerToolbar.scrollIntoView({ behavior: 'auto', block: 'start' });
  });
  elements.nextBottom.addEventListener('click', async () => {
    if (await moveChapter(1)) elements.readerToolbar.scrollIntoView({ behavior: 'auto', block: 'start' });
  });
  elements.backToTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'auto' }));
  elements.exportBackup.addEventListener('click', exportLocalBackup);
  elements.importBackup.addEventListener('click', () => elements.importFile.click());
  elements.importFile.addEventListener('change', async () => {
    const [file] = elements.importFile.files || [];
    if (file) {
      await importLocalBackup(file);
    }
    elements.importFile.value = '';
  });

  elements.searchForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const searchRequestVersion = ++state.searchRequestVersion;
    const query = elements.searchInput.value.trim();
    if (!query) {
      state.searchMatches = null;
      state.searchTerm = '';
      state.globalSearch = null;
      elements.searchSummary.hidden = true;
      elements.searchSummaryText.textContent = '';
      hideSearchButtons();
      renderChapter();
      showStatus('Digite uma referência ou uma palavra para buscar.', true);
      return;
    }
    try {
      await runSearch(query, searchRequestVersion);
      if (searchRequestVersion === state.searchRequestVersion) {
        showStatus('');
      }
    } catch (error) {
      if (searchRequestVersion !== state.searchRequestVersion) {
        return;
      }
      console.error('[bible] Falha na busca.', error);
      showStatus(error.message || 'Não foi possível concluir a busca.', true);
    }
  });
  elements.searchLoadMore.addEventListener('click', loadMoreSearchResults);
  // Refaz a busca com "*": a palavra e todas as que começam com ela.
  elements.searchPrefix.addEventListener('click', () => {
    const words = parseWordQuery(state.globalSearch?.term ?? '')?.words ?? [];
    if (words.length !== 1) return;
    elements.searchInput.value = `${searchedWord()}*`;
    elements.searchForm.requestSubmit();
  });
  elements.searchOffer.addEventListener('click', () => openOfferedSubject());
  // Três palavras já são uma frase (menos em "1 Coríntios 13"): a busca por frase vai ficando pronta enquanto a pessoa digita.
  elements.searchInput.addEventListener('input', () => {
    if (!/\S+\s+\S+\s+\D\S*$/.test(elements.searchInput.value.trim())) return;
    prepareSearch().catch((error) => console.warn('[busca] A busca por frase não ficou pronta antes; fica na hora de buscar.', error));
  });

  elements.noteForm.addEventListener('submit', (event) => {
    event.preventDefault();
    saveNote(elements.noteText.value);
  });
  elements.shareImageButton.addEventListener('click', sharePreparedImage);
  elements.shareTextButton.addEventListener('click', sharePreparedText);
  elements.downloadShareImage.addEventListener('click', downloadPreparedImage);
  // Fila de números: um toque junta ou tira; as setas do teclado andam entre os números.
  elements.shareNumbers.addEventListener('click', (event) => {
    const button = event.target.closest('.share-number');
    if (!button || !state.share) return;
    for (const item of elements.shareNumbers.children) item.tabIndex = item === button ? 0 : -1;
    chooseShareVerses(toggleNumber(state.share.chosen, Number(button.dataset.number)));
  });
  elements.shareNumbers.addEventListener('keydown', (event) => {
    const items = [...elements.shareNumbers.children];
    const index = items.indexOf(event.target);
    const next = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: items.length - 1 }[event.key];
    if (index < 0 || next === undefined) return;
    event.preventDefault();
    focusShareNumber(items[Math.min(Math.max(next, 0), items.length - 1)]);
  });
  elements.shareComplete.addEventListener('click', () => {
    if (!state.share) return;
    const { chosen, options } = state.share;
    const last = chosen.at(-1);
    chooseShareVerses([...chosen, ...skippedNumbers(chosen, options)].sort((first, second) => first - second));
    // O botão some: o foco vai para o último número do trecho.
    focusShareNumber(elements.shareNumbers.querySelector(`[data-number="${last}"]`));
  });
  elements.shareAsImage.addEventListener('click', () => {
    if (!state.share) return;
    state.share.asImage = true;
    renderShare();
    showShareMessage(shareTip());
    prepareShareCard();
    focusShareNumber([...elements.shareNumbers.children].find((button) => button.tabIndex === 0));
  });
  elements.sharePhoto.addEventListener('change', () => {
    const photoFile = elements.sharePhoto.files?.[0];
    if (!photoFile || !state.share) return;
    try {
      validateVersePhoto(photoFile);
    } catch (error) {
      // Arquivo que não serve: fica como estava (inclusive a foto de antes, se houver).
      elements.sharePhoto.value = '';
      showShareMessage(error.message);
      return;
    }
    state.share.photo = photoFile;
    elements.sharePhotoName.textContent = photoFile.name;
    elements.removeSharePhoto.hidden = false;
    renderShare();
    showShareMessage(shareTip());
    prepareShareCard();
  });
  elements.removeSharePhoto.addEventListener('click', () => {
    resetSharePhoto();
    if (!state.share) return;
    renderShare();
    showShareMessage(shareTip());
    prepareShareCard();
    elements.sharePhoto.focus({ preventScroll: true });
  });
  elements.copyShareText.addEventListener('click', async () => {
    const selectText = () => {
      elements.shareText.focus();
      elements.shareText.select();
      showShareMessage('Cópia automática indisponível. O texto está selecionado: copie manualmente.');
    };
    if (typeof navigator.clipboard?.writeText !== 'function') {
      selectText();
      return;
    }
    try {
      await navigator.clipboard.writeText(elements.shareText.value);
      const many = state.share?.chosen.length > 1;
      elements.shareDialog.close();
      showStatus(`${many ? 'Versículos copiados' : 'Versículo copiado'} para compartilhar.`);
    } catch (error) {
      console.error('[share] Não foi possível copiar o versículo.', error);
      selectText();
    }
  });
  elements.deleteNote.addEventListener('click', () => saveNote(''));
  document.querySelector('#close-note').addEventListener('click', () => elements.noteDialog.close());
  document.querySelector('#cancel-note').addEventListener('click', () => elements.noteDialog.close());
  elements.closeShare.addEventListener('click', () => elements.shareDialog.close());
  elements.shareDialog.addEventListener('close', () => {
    state.shareRequestVersion += 1;
    resetSharePhoto();
    state.share = null;
    clearShareImage();
    elements.shareNumbers.replaceChildren();
  });
}

/**
 * Move o leitor para o capítulo anterior ou seguinte do mesmo livro.
 * @param {-1 | 1} direction Direção da navegação.
 * @returns {Promise<boolean>} Indica se o capítulo foi carregado.
 */
async function moveChapter(direction) {
  try {
    const chapters = await getChapters(state.currentBookId);
    const currentIndex = chapters.findIndex((item) => Number(item.chapter) === state.currentChapter);
    const target = chapters[currentIndex + direction];
    if (target) {
      return await loadChapter(state.currentBookId, Number(target.chapter));
    }
  } catch (error) {
    console.error('[bible] Falha ao navegar entre capítulos.', error);
    showStatus(error.message || 'Não foi possível mudar de capítulo.', true);
  }
  return false;
}

/** Aviso dos recursos de IA quando não há internet. */
const OFFLINE_AI_MESSAGE = 'Sem internet. O estudo e as perguntas com IA precisam de conexão; a leitura continua normalmente.';

/**
 * Guarda de onde veio o texto bíblico e atualiza o aviso de conexão.
 * @param {'online'|'local'} source Bíblia online ou cópia do aparelho.
 * @returns {void}
 */
function setBibleSource(source) {
  if (state.bibleSource === source) return;
  state.bibleSource = source;
  renderConnection();
}

/**
 * Aviso de conexão: rótulo do topo (computador) e faixa visível em qualquer tela.
 * @returns {void}
 */
function renderConnection() {
  const notice = connectionNotice({ online: navigator.onLine !== false, source: state.bibleSource });
  elements.onlineLabelText.textContent = notice.label;
  elements.onlineLabel.classList.toggle('is-offline', notice.offline);
  elements.connectionBanner.textContent = notice.banner;
  elements.connectionBanner.hidden = !notice.banner;
}

/**
 * Acompanha a internet caindo e voltando. Quando volta, o capítulo seguinte já tenta a Bíblia online.
 * @returns {void}
 */
function initializeConnection() {
  window.addEventListener('offline', renderConnection);
  window.addEventListener('online', () => {
    // De volta à rede: o aviso some; a próxima leitura confirma (ou não) a Bíblia online.
    if (state.bibleSource === 'local') state.bibleSource = 'online';
    renderConnection();
  });
  renderConnection();
}

/**
 * Registra o service worker (sw.js), que guarda o app e a Bíblia no aparelho para abrir sem internet.
 * Só em HTTPS ou no servidor local; falhar aqui não atrapalha a leitura online.
 * @returns {void}
 */
function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  const local = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  if (location.protocol !== 'https:' && !local) return;
  const register = () => navigator.serviceWorker.register('./sw.js').catch((error) => {
    console.warn('[pwa] Não foi possível preparar a leitura sem internet.', error);
  });
  // Depois de a página carregar, para não disputar a rede com a primeira leitura.
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register, { once: true });
}

/**
 * Está aberto como aplicativo instalado (tela cheia, sem barra do navegador)?
 * @returns {boolean} true quando instalado.
 */
function isRunningInstalled() {
  return Boolean(window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true);
}

/**
 * Mostra ou esconde o cartão "Tenha a Bíblia Viva na tela inicial" e o item "Instalar app" do menu.
 * @returns {void}
 */
function renderInstallOffer() {
  let dismissedAt = null;
  try {
    dismissedAt = Number(localStorage.getItem(INSTALL_DISMISS_KEY)) || null;
  } catch {
    // Armazenamento bloqueado: o cartão aparece normalmente.
  }
  const offer = installOffer({
    standalone: isRunningInstalled(),
    ios: isIosDevice({ userAgent: navigator.userAgent, maxTouchPoints: navigator.maxTouchPoints }),
    canPrompt: Boolean(state.installPrompt),
    dismissedAt,
  });
  elements.installNav.hidden = !offer.mode;
  elements.installCard.hidden = !offer.showCard;
  elements.installCard.dataset.mode = offer.mode ?? '';
  if (offer.mode === 'ios') {
    elements.installText.textContent = 'No iPhone ou iPad: toque em Compartilhar (o quadrado com a seta para cima) e depois em “Adicionar à Tela de Início”. Depois é só abrir pelo ícone, até sem internet.';
    elements.installAccept.hidden = true;
    elements.installDismiss.textContent = 'Entendi';
  } else {
    elements.installText.textContent = 'Abra como aplicativo, com um toque, e leia mesmo sem internet.';
    elements.installAccept.hidden = false;
    elements.installDismiss.textContent = 'Agora não';
  }
  // O convite da notificação espera o de instalar sair da tela.
  renderNotify();
}

/**
 * Instalar como aplicativo: guarda o convite do navegador, liga os botões e some depois de instalado.
 * @returns {void}
 */
function initializeInstall() {
  window.addEventListener('beforeinstallprompt', (event) => {
    // O navegador mostraria a própria faixa; o app oferece no lugar e na hora certos.
    event.preventDefault();
    state.installPrompt = event;
    renderInstallOffer();
  });
  window.addEventListener('appinstalled', () => {
    state.installPrompt = null;
    renderInstallOffer();
    showStatus('Bíblia Viva instalada. Abra pelo ícone na tela inicial, até sem internet.');
  });
  elements.installAccept.addEventListener('click', async () => {
    const prompt = state.installPrompt;
    if (!prompt) return;
    // O convite só pode ser usado uma vez.
    state.installPrompt = null;
    try {
      await prompt.prompt();
      await prompt.userChoice;
    } catch (error) {
      console.warn('[pwa] O navegador não abriu a instalação.', error);
    }
    renderInstallOffer();
  });
  elements.installDismiss.addEventListener('click', () => {
    try {
      localStorage.setItem(INSTALL_DISMISS_KEY, String(Date.now()));
    } catch {
      // Sem armazenamento: só esconde agora.
    }
    elements.installCard.hidden = true;
    // O lembrete de proteger os dados espera o cartão de instalar sair da tela.
    renderCloudCard();
  });
  elements.installNav.addEventListener('click', () => {
    if (state.installPrompt) {
      elements.installAccept.click();
      return;
    }
    // iPhone: mostra de novo as instruções.
    try {
      localStorage.removeItem(INSTALL_DISMISS_KEY);
    } catch {
      // Sem armazenamento: segue assim mesmo.
    }
    renderInstallOffer();
    // O cartão fica no fim da página "Hoje".
    activateView('today');
    // 'auto' respeita quem pediu menos movimento no sistema.
    elements.installCard.scrollIntoView({ behavior: 'auto', block: 'center' });
  });
  renderInstallOffer();
}

/* ---------- Notificação diária (Web Push pelo servidor de notificações na Cloudflare) ----------
 * O app inscreve o aparelho com horário e fuso; na hora, o servidor manda um aviso sem conteúdo e o
 * sw.js mostra "Hora da Palavra" com o versículo do dia. Tudo some enquanto src/notify-config.mjs
 * estiver vazio. Passo a passo do servidor: notificacoes/README.md.
 */

/** Tempo máximo esperando o servidor de notificações responder. */
const NOTIFY_REQUEST_TIMEOUT_MS = 15000;
/** Tempo máximo esperando o service worker ficar pronto. */
const NOTIFY_READY_TIMEOUT_MS = 10000;

/**
 * Erro com mensagem já pronta para a tela.
 */
class NotifyError extends Error {}

/**
 * Lê a configuração da notificação guardada no aparelho.
 * @returns {ReturnType<typeof parseNotifySettings>} Configuração.
 */
function readNotifySettings() {
  try {
    return parseNotifySettings(JSON.parse(localStorage.getItem(NOTIFY_STORAGE_KEY) || 'null'));
  } catch {
    return parseNotifySettings(null);
  }
}

/**
 * Guarda a configuração da notificação.
 * @param {ReturnType<typeof parseNotifySettings>} settings Configuração.
 * @returns {void}
 */
function saveNotifySettings(settings) {
  state.notify.settings = parseNotifySettings(settings);
  try {
    localStorage.setItem(NOTIFY_STORAGE_KEY, JSON.stringify(state.notify.settings));
  } catch {
    // Sem armazenamento: vale só nesta visita (o servidor continua mandando).
  }
}

/**
 * O que dá para fazer com notificações neste aparelho agora.
 * @returns {ReturnType<typeof notifySupport>} Estado.
 */
function currentNotifySupport() {
  const nav = globalThis.navigator ?? {};
  return notifySupport({
    configured: isNotifyConfigured(notifyConfig),
    hasServiceWorker: 'serviceWorker' in nav,
    hasPushManager: typeof globalThis.PushManager === 'function',
    hasNotification: typeof globalThis.Notification === 'function',
    ios: isIosDevice({ userAgent: nav.userAgent ?? '', maxTouchPoints: nav.maxTouchPoints ?? 0 }),
    standalone: isRunningInstalled(),
    permission: typeof globalThis.Notification === 'function' ? globalThis.Notification.permission : 'default',
  });
}

/**
 * Fuso do aparelho (o servidor manda no horário local de cada um).
 * @returns {string} Fuso IANA, ex.: America/Sao_Paulo.
 */
function deviceTimeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Sao_Paulo';
  } catch {
    return 'America/Sao_Paulo';
  }
}

/**
 * Espera uma promessa por no máximo "ms"; depois, falha com a mensagem dada.
 * @template T
 * @param {Promise<T>} promise Promessa.
 * @param {number} ms Tempo limite.
 * @param {string} message Mensagem do erro.
 * @returns {Promise<T>} Resultado.
 */
function withTimeout(promise, ms, message) {
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      timer = window.setTimeout(() => reject(new NotifyError(message)), ms);
    }),
  ]).finally(() => window.clearTimeout(timer));
}

/**
 * Service worker ativo (registra agora se ainda não registrou).
 * @returns {Promise<ServiceWorkerRegistration>} Registro.
 */
async function notifyRegistration() {
  const existing = await navigator.serviceWorker.getRegistration('./');
  if (!existing) await navigator.serviceWorker.register('./sw.js');
  return withTimeout(navigator.serviceWorker.ready, NOTIFY_READY_TIMEOUT_MS, 'O app ainda está se preparando. Tente de novo em instantes.');
}

/**
 * Mesma chave pública? (inscrição feita antes de o servidor trocar de chave precisa ser refeita)
 * @param {ArrayBuffer|null|undefined} current Chave da inscrição atual.
 * @param {Uint8Array} expected Chave configurada.
 * @returns {boolean} true quando confere (ou quando o navegador não informa).
 */
function sameServerKey(current, expected) {
  if (!current) return true;
  const bytes = new Uint8Array(current);
  return bytes.length === expected.length && bytes.every((byte, index) => byte === expected[index]);
}

/**
 * Inscrição de notificação deste aparelho (cria se não houver). Pressupõe permissão concedida.
 * @param {ServiceWorkerRegistration} registration Registro do service worker.
 * @returns {Promise<PushSubscription>} Inscrição.
 */
async function ensurePushSubscription(registration) {
  const key = base64UrlToBytes(notifyConfig.vapidPublicKey);
  let subscription = await registration.pushManager.getSubscription();
  if (subscription && !sameServerKey(subscription.options?.applicationServerKey, key)) {
    await subscription.unsubscribe();
    subscription = null;
  }
  // userVisibleOnly: todo aviso vira notificação na tela (exigência dos navegadores).
  return subscription || registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
}

/**
 * Chama o servidor de notificações.
 * @param {'inscrever'|'cancelar'} action Rota.
 * @param {object} body Corpo JSON.
 * @returns {Promise<object>} Resposta.
 */
async function callNotifyServer(action, body) {
  const url = new URL(action, notifyConfig.workerUrl.replace(/\/?$/, '/'));
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), NOTIFY_REQUEST_TIMEOUT_MS);
  let response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      cache: 'no-store',
      signal: controller.signal,
    });
  } catch {
    throw new NotifyError('Não deu para falar com o servidor de notificações. Confira a internet e tente de novo.');
  } finally {
    window.clearTimeout(timer);
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    console.info('[notify] O servidor recusou o pedido.', response.status, data.error);
    throw new NotifyError('O servidor de notificações não aceitou agora. Tente de novo mais tarde.');
  }
  return data;
}

/**
 * Manda (ou confirma) a inscrição no servidor e guarda no aparelho.
 * @param {PushSubscription} subscription Inscrição.
 * @param {string} time Horário "HH:MM".
 * @returns {Promise<void>}
 */
async function registerNotify(subscription, time) {
  const { endpoint, keys, expirationTime } = subscription.toJSON();
  await callNotifyServer('inscrever', { endpoint, keys, expirationTime: expirationTime ?? null, time, timeZone: deviceTimeZone() });
  saveNotifySettings({ enabled: true, time, endpoint, syncedAt: dateKey(new Date()) });
}

/**
 * Mostra uma mensagem no topo da folha de notificação.
 * @param {string} message Texto ('' esconde).
 * @param {boolean} [isError] Erro (vermelho).
 * @returns {void}
 */
function showNotifyState(message, isError = false) {
  elements.notifyState.textContent = message;
  elements.notifyState.hidden = !message;
  elements.notifyState.dataset.tone = isError ? 'error' : 'ok';
}

/**
 * Marca o horário escolhido na folha (chips e lista) e ajusta o botão principal.
 * @param {string} time Horário.
 * @returns {void}
 */
function selectNotifyTime(time) {
  state.notify.selectedTime = normalizeNotifyTime(time) ?? DEFAULT_NOTIFY_TIME;
  renderNotify();
}

/**
 * Atualiza tudo da notificação: convite na tela inicial, item na ofensiva e a folha.
 * @returns {void}
 */
function renderNotify() {
  const support = currentNotifySupport();
  const { settings } = state.notify;
  let dismissedAt = null;
  try {
    dismissedAt = Number(localStorage.getItem(NOTIFY_DISMISS_KEY)) || null;
  } catch {
    // Sem armazenamento: o convite pode aparecer.
  }
  elements.notifyCard.hidden = !shouldOfferNotify({
    settings,
    support,
    dismissedAt,
    // Já leu um capítulo ou terminou o momento de hoje.
    hasRead: Object.keys(getReadingLog().chapters ?? {}).length > 0 || getMomentProgress().done,
    installCardVisible: !elements.installCard.hidden,
  });

  // Na janela da ofensiva: aparece sempre que o servidor estiver configurado.
  elements.streakNotify.hidden = support === 'unconfigured';
  elements.streakNotifyText.textContent = settings.enabled
    ? `Ativada: todo dia às ${formatNotifyTime(settings.time)}.`
    : 'Receba o versículo do dia no horário que escolher.';
  elements.streakNotifyButton.textContent = settings.enabled ? 'Mudar' : 'Ativar';

  // Folha: ajuda quando o aparelho não dá, ou os controles.
  const help = {
    'ios-install': 'No iPhone e no iPad, a notificação só funciona com a Bíblia Viva instalada: toque em Compartilhar, depois em “Adicionar à Tela de Início”, e abra pelo ícone.',
    unsupported: 'Este navegador não recebe notificações de sites. No Android, use o Chrome; no computador, Chrome, Edge ou Firefox.',
    denied: 'As notificações da Bíblia Viva estão bloqueadas neste navegador. Libere em Configurações do site (o cadeado ao lado do endereço) e volte aqui.',
  }[support] ?? '';
  elements.notifyHelp.textContent = help;
  elements.notifyHelp.hidden = !help;
  elements.notifySetup.hidden = support !== 'ready';

  const time = state.notify.selectedTime;
  for (const chip of document.querySelectorAll('.notify-chip')) {
    chip.setAttribute('aria-pressed', String(chip.dataset.time === time));
  }
  elements.notifySelect.value = time;
  elements.notifyPreviewTime.textContent = formatNotifyTime(time);
  const unchanged = settings.enabled && settings.time === time;
  elements.notifySave.hidden = unchanged;
  elements.notifySave.textContent = settings.enabled ? `Mudar para ${formatNotifyTime(time)}` : `Ativar às ${formatNotifyTime(time)}`;
  elements.notifyManage.hidden = !settings.enabled;
  for (const button of [elements.notifySave, elements.notifyTest, elements.notifyDisable]) {
    button.disabled = state.notify.busy;
  }
}

/**
 * Abre a folha de notificação.
 * @returns {void}
 */
function openNotifySheet() {
  state.notify.selectedTime = state.notify.settings.time;
  showNotifyState(state.notify.settings.enabled ? `Ativada: todo dia às ${formatNotifyTime(state.notify.settings.time)}.` : '');
  renderNotify();
  if (!elements.notifyDialog.open) elements.notifyDialog.showModal();
}

/**
 * Roda uma ação da folha com os botões travados e mensagem de erro amigável.
 * @param {() => Promise<void>} action Ação.
 * @returns {Promise<void>}
 */
async function runNotifyAction(action) {
  if (state.notify.busy) return;
  state.notify.busy = true;
  renderNotify();
  try {
    await action();
  } catch (error) {
    if (!(error instanceof NotifyError)) console.warn('[notify] Falha na notificação.', error);
    showNotifyState(error instanceof NotifyError ? error.message : 'Não deu para ativar a notificação agora. Tente de novo.', true);
  } finally {
    state.notify.busy = false;
    renderNotify();
  }
}

/**
 * Ativa a notificação no horário escolhido (ou muda o horário).
 * @returns {Promise<void>}
 */
function enableNotify() {
  const time = state.notify.selectedTime;
  return runNotifyAction(async () => {
    // O pedido de permissão vem logo do toque: o iPhone e o Safari exigem isso.
    const permission = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
    if (permission !== 'granted') {
      throw new NotifyError(permission === 'denied'
        ? 'Notificações bloqueadas. Para receber, libere nas configurações do site e tente de novo.'
        : 'Sem a permissão, a notificação não chega. Quando quiser, toque em ativar de novo.');
    }
    showNotifyState('Ativando…');
    const subscription = await ensurePushSubscription(await notifyRegistration());
    await registerNotify(subscription, time);
    showNotifyState(`Pronto! Todo dia às ${formatNotifyTime(time)} chega o versículo do dia.`);
  });
}

/**
 * Desativa: avisa o servidor e cancela a inscrição do aparelho.
 * @returns {Promise<void>}
 */
function disableNotify() {
  return runNotifyAction(async () => {
    try {
      const registration = await navigator.serviceWorker.getRegistration('./');
      const subscription = await registration?.pushManager.getSubscription();
      if (subscription) {
        const { endpoint, keys } = subscription.toJSON();
        try {
          await callNotifyServer('cancelar', { endpoint, auth: keys?.auth });
        } catch (error) {
          // Sem servidor agora: cancelar no aparelho basta (o próximo aviso falha e o servidor apaga).
          console.info('[notify] Cancelamento fica só no aparelho.', error.message);
        }
        await subscription.unsubscribe();
      }
    } finally {
      saveNotifySettings({ ...state.notify.settings, enabled: false, endpoint: null, syncedAt: null });
    }
    showNotifyState('Notificação desativada. Dá para ativar de novo quando quiser.');
  });
}

/**
 * Mostra agora a mesma notificação que chega no horário (sem passar pelo servidor).
 * @returns {Promise<void>}
 */
function testNotify() {
  return runNotifyAction(async () => {
    if (Notification.permission !== 'granted') throw new NotifyError('A permissão de notificação foi tirada. Ative de novo.');
    const registration = await notifyRegistration();
    registration.active?.postMessage({ type: 'notificacao-teste' });
    showNotifyState('Teste enviado. Se não apareceu, confira se o celular está no silencioso ou em “Não perturbe”.');
  });
}

/**
 * Ao abrir o app: confere se a inscrição continua valendo e confirma com o servidor de vez em quando.
 * @returns {Promise<void>}
 */
async function resyncNotify() {
  const { settings } = state.notify;
  if (!settings.enabled) return;
  const support = currentNotifySupport();
  if (support === 'unconfigured' || support === 'unsupported' || support === 'ios-install') return;
  if (Notification.permission !== 'granted') {
    // Permissão tirada nas configurações do aparelho: mostra desativada.
    saveNotifySettings({ ...settings, enabled: false });
    renderNotify();
    return;
  }
  try {
    const subscription = await ensurePushSubscription(await notifyRegistration());
    if (needsResync(settings, subscription.endpoint, dateKey(new Date()))) {
      await registerNotify(subscription, settings.time);
    }
  } catch (error) {
    // Fica para a próxima abertura.
    console.info('[notify] Confirmação da notificação adiada.', error.message);
  }
  renderNotify();
}

/**
 * Notificação diária: liga botões e mostra o convite quando fizer sentido.
 * @returns {void}
 */
function initializeNotify() {
  state.notify.settings = readNotifySettings();
  state.notify.selectedTime = state.notify.settings.time;
  if (currentNotifySupport() === 'unconfigured') {
    // Servidor ainda não configurado: nada da notificação aparece.
    elements.notifyCard.hidden = true;
    elements.streakNotify.hidden = true;
    return;
  }
  // Lista "Outro horário": de 30 em 30 minutos.
  elements.notifySelect.replaceChildren(...NOTIFY_TIMES.map((time) => {
    const option = document.createElement('option');
    option.value = time;
    option.textContent = formatNotifyTime(time);
    return option;
  }));
  for (const chip of document.querySelectorAll('.notify-chip')) {
    chip.addEventListener('click', () => selectNotifyTime(chip.dataset.time));
  }
  elements.notifySelect.addEventListener('change', () => selectNotifyTime(elements.notifySelect.value));
  elements.notifyCardOpen.addEventListener('click', openNotifySheet);
  elements.streakNotifyButton.addEventListener('click', () => {
    elements.streakDialog.close();
    openNotifySheet();
  });
  elements.notifyCardDismiss.addEventListener('click', () => {
    try {
      localStorage.setItem(NOTIFY_DISMISS_KEY, String(Date.now()));
    } catch {
      // Sem armazenamento: só esconde agora.
    }
    elements.notifyCard.hidden = true;
  });
  document.querySelector('#close-notify').addEventListener('click', () => elements.notifyDialog.close());
  elements.notifySave.addEventListener('click', enableNotify);
  elements.notifyTest.addEventListener('click', testNotify);
  elements.notifyDisable.addEventListener('click', disableNotify);
  // Permissão mudada fora do app (configurações do navegador) ou instalação concluída.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') renderNotify();
  });
  renderNotify();
  // Depois da primeira leitura, sem disputar a rede.
  window.setTimeout(resyncNotify, 3000);
}

/**
 * Endereço aberto pela notificação: ?versiculo=LIVRO.CAP.VERS.
 * @returns {{bookId: string, chapter: number, verse: number}|null} Versículo pedido.
 */
function takeVerseLink() {
  const link = parseVerseLink(globalThis.location?.search ?? '');
  if (link) {
    // Tira o parâmetro do endereço: atualizar a página volta à leitura normal.
    try {
      globalThis.history?.replaceState(null, '', `${location.pathname}${location.hash}`);
    } catch {
      // Sem histórico: o parâmetro fica, sem problema.
    }
  }
  return link;
}

/* ---------- Planos de leitura ----------
 * Catálogo, página do plano, barra e fim do dia no leitor, cartão na tela inicial e plano concluído.
 * Regras em src/plans.mjs; dados em data/planos.json; andamento no IndexedDB (src/plan-store.mjs),
 * que o sw.js lê para a notificação trazer a leitura do dia.
 */

/** Arquivo dos planos (gerado por tools/gerar-planos.mjs). */
const PLANS_URL = './data/planos.json';
/** Até quantos dias a barrinha mostra um traço por dia; acima disso, vira uma barra contínua. */
const PLAN_SEGMENTS_MAX = 31;
/** Dias mostrados na lista de um plano longo antes de "Ver os N dias". */
const PLAN_DAYS_PREVIEW = 8;

/** Desenho de cada ícone de plano (traços de 24 × 24, como os outros ícones do app). */
const PLAN_ICONS = {
  livro: ['M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z', 'M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5'],
  musica: ['M9 18V5l11-2v13', 'M3 18a3 3 0 1 0 6 0a3 3 0 1 0 -6 0', 'M14 16a3 3 0 1 0 6 0a3 3 0 1 0 -6 0'],
  lampada: ['M9 18h6M10 21h4', 'M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.4 1.1 2.2h5c0-.8.4-1.6 1.1-2.2A6 6 0 0 0 12 3z'],
  vento: ['M3 8h10a3 3 0 1 0-3-3', 'M3 12h15a3 3 0 1 1-3 3', 'M3 16h7'],
  sol: ['M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8', 'M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4'],
  estrela: ['M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6l-5.4 2.9 1.2-6-4.5-4.2 6.1-.7z'],
  caminho: ['M4 19a2 2 0 1 0 4 0a2 2 0 1 0 -4 0', 'M16 5a2 2 0 1 0 4 0a2 2 0 1 0 -4 0', 'M8 19h8a3 3 0 0 0 0-6H8a3 3 0 0 1 0-6h8'],
  calendario: ['M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z', 'M3 10h18M8 3v4M16 3v4'],
  // Planos de época.
  ampulheta: ['M6 3h12M6 21h12', 'M7 3c0 4 4 6 5 9 1-3 5-5 5-9', 'M7 21c0-4 4-6 5-9 1 3 5 5 5 9'],
  cruz: ['M12 3v18M7 8h10'],
  chama: ['M12 3c1 3 4 5 4 9a4 4 0 0 1-8 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 0-8z'],
  coracao: ['M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z'],
  // Seta das linhas do catálogo.
  chevron: ['M9 6l6 6-6 6'],
};

/**
 * Hoje no relógio do aparelho (AAAA-MM-DD), a mesma conta da ofensiva.
 * @returns {string} Dia.
 */
function planToday() {
  return dateKey(new Date());
}

/**
 * Endereço do app, sem parâmetros (base dos links de convite).
 * @returns {string} Endereço.
 */
function appBaseUrl() {
  return `${location.origin}${location.pathname}`;
}

/**
 * Soma dias a uma data AAAA-MM-DD (calendário local).
 * @param {string} key Data.
 * @param {number} amount Dias.
 * @returns {string} Nova data.
 */
function addPlanDays(key, amount) {
  return shiftDay(key, amount);
}

/**
 * Texto da linha do catálogo: quando começar (planos de época antes do dia ideal) ou o resumo.
 * @param {object} plan Plano.
 * @param {string} today Hoje.
 * @returns {string} Texto.
 */
function planRowMeta(plan, today) {
  const ideal = idealStart(plan, today);
  if (ideal) return `Comece em ${formatPlanDayMonth(ideal.date)}${ideal.name ? ` · ${ideal.name}` : ''}`;
  return `${plan.summary} · ${plan.minutesPerDay} min por dia`;
}

/**
 * Nome de um capítulo ("PSA.23" → "Salmos 23").
 * @param {string} reference Capítulo.
 * @returns {string} Nome.
 */
function planReferenceLabel(reference) {
  const [bookId, chapter] = reference.split('.');
  return `${getBookName(bookId)} ${chapter}`;
}

/**
 * Cria um ícone de plano em SVG (sem innerHTML).
 * @param {string} name Nome do ícone (PLAN_ICONS).
 * @returns {SVGSVGElement} Ícone.
 */
function createPlanIcon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  for (const d of PLAN_ICONS[name] ?? PLAN_ICONS.livro) {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', d);
    svg.append(path);
  }
  return svg;
}

/**
 * Pequeno atalho para criar um elemento com classe e texto.
 * @param {string} tag Tag.
 * @param {string} [className] Classe.
 * @param {string} [text] Texto.
 * @returns {HTMLElement} Elemento.
 */
function planElement(tag, className = '', text = '') {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

/**
 * Barrinha de progresso: um traço por dia (planos de até 31 dias) ou uma barra contínua.
 * @param {number} done Dias concluídos.
 * @param {number} total Dias do plano.
 * @param {boolean} hasToday Destaca o dia de hoje (o próximo).
 * @returns {HTMLElement} Barrinha.
 */
function createPlanProgress(done, total, hasToday) {
  if (total <= PLAN_SEGMENTS_MAX) {
    const row = planElement('div', 'plan-segments');
    row.setAttribute('role', 'img');
    row.setAttribute('aria-label', `${done} de ${total} dias lidos`);
    for (let index = 0; index < total; index += 1) {
      const state = index < done ? ' is-done' : index === done && hasToday ? ' is-today' : '';
      row.append(planElement('span', `plan-segment${state}`));
    }
    return row;
  }
  const bar = planElement('div', 'plan-progress-bar');
  bar.setAttribute('role', 'progressbar');
  bar.setAttribute('aria-label', 'Progresso do plano');
  bar.setAttribute('aria-valuemin', '0');
  bar.setAttribute('aria-valuemax', String(total));
  bar.setAttribute('aria-valuenow', String(done));
  const fill = planElement('span');
  fill.style.width = `${Math.round((done / total) * 100)}%`;
  bar.append(fill);
  return bar;
}

/**
 * Preenche uma barra de progresso que já está na página.
 * @param {HTMLElement} bar Barra (.plan-progress-bar).
 * @param {number} done Dias concluídos.
 * @param {number} total Dias do plano.
 * @returns {void}
 */
function fillPlanBar(bar, done, total) {
  bar.setAttribute('aria-valuemax', String(total));
  bar.setAttribute('aria-valuenow', String(done));
  bar.querySelector('span').style.width = `${total ? Math.round((done / total) * 100) : 0}%`;
}

/**
 * Carrega os planos e o andamento: primeiro a cópia do localStorage (na hora), depois a do
 * IndexedDB, se for mais nova. Garante que o IndexedDB fique em dia para a notificação.
 * @returns {Promise<void>}
 */
function initializePlans() {
  state.plans.ready = (async () => {
    try {
      const response = await fetch(PLANS_URL);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      state.plans.list = Array.isArray(data?.plans) ? data.plans : [];
    } catch (error) {
      // Sem os planos (sem internet na primeira visita), o resto do app continua normal.
      console.info('[planos] Não foi possível carregar os planos.', error.message);
      state.plans.list = [];
    }
    const today = planToday();
    const settle = (raw) => migrateLegacyProgress(normalizePlanState(raw, state.plans.list), state.completedDays, state.plans.list, today);
    const mirror = readPlanMirror();
    state.plans.data = settle(mirror);
    state.plans.loaded = true;
    renderPlansEverywhere();

    const fromDb = await readPlanDb();
    const newest = newestPlanState(fromDb, readPlanMirror());
    const final = settle(newest.value);
    const changed = JSON.stringify(final) !== JSON.stringify(state.plans.data);
    state.plans.data = final;
    if (changed) renderPlansEverywhere();
    // Grava se o IndexedDB não tem a versão final (primeira vez, migração ou cópia mais nova no localStorage).
    if (JSON.stringify(normalizePlanState(fromDb, state.plans.list)) !== JSON.stringify(final) && (final.activeId || Object.keys(final.progress).length || fromDb || mirror)) {
      await writePlanState({ ...final, updatedAt: final.updatedAt ?? new Date().toISOString() });
    }
  })();
  return state.plans.ready;
}

/**
 * Guarda um novo andamento (IndexedDB + localStorage) e redesenha.
 * @param {object} next Novo estado.
 * @returns {Promise<void>}
 */
async function savePlans(next) {
  state.plans.data = { ...next, updatedAt: new Date().toISOString() };
  renderPlansEverywhere();
  const saved = await writePlanState(state.plans.data);
  if (!saved.db && !saved.storage) {
    showStatus('O navegador não deixou salvar o andamento do plano. Ele vale só enquanto esta página estiver aberta.', true);
  }
}

/**
 * Redesenha tudo que depende do plano.
 * @returns {void}
 */
function renderPlansEverywhere() {
  renderTodayPlan();
  if (state.activeView === 'plan') renderPlansView();
  renderPlanReading();
  renderNotifyContent();
}

/**
 * Cartão do plano em andamento, no topo do catálogo. Nunca fala em atraso.
 * @param {HTMLElement} container Onde desenhar.
 * @returns {void}
 */
function renderPlanStatusCard(container) {
  const status = state.plans.loaded ? planStatus(state.plans.data, state.plans.list, planToday()) : null;
  container.replaceChildren();
  if (!status) {
    container.hidden = true;
    return;
  }
  container.hidden = false;
  const { plan, progress, day, dayNumber, mood } = status;
  const total = plan.days.length;

  const top = planElement('div', 'plan-status-top');
  top.append(planElement('p', 'plan-status-eyebrow', 'SEU PLANO'));
  const dayText = mood === 'waiting' ? `Começa em ${formatPlanDate(progress.startsOn)}`
    : mood === 'finished' ? 'Concluído ✓'
      : `Dia ${dayNumber} de ${total}`;
  top.append(planElement('p', 'plan-status-day', dayText));

  const title = planElement('h2', 'plan-status-title', plan.title);
  const texts = [];
  if (mood === 'waiting') {
    texts.push(`Faltam ${status.daysUntilStart} ${status.daysUntilStart === 1 ? 'dia' : 'dias'}. No dia, a primeira leitura já estará aqui.`);
  } else if (mood === 'finished') {
    texts.push(`Você leu os ${total} dias. Que tal escolher o próximo plano?`);
  } else if (mood === 'today-done') {
    texts.push(`Leitura de hoje feita ✓ Amanhã: ${day.label} · ${day.minutes} min.`);
  } else {
    texts.push(`Hoje: ${day.label} · cerca de ${day.minutes} min${day.about ? `. ${day.about}` : ''}.`);
  }
  if (progress.partial.length && day) {
    texts.push(`${progress.partial.length} de ${day.readings.length} capítulos de hoje já lidos.`);
  }
  container.append(top, title, ...texts.map((text) => planElement('p', 'plan-status-text', text)));
  if (mood !== 'waiting') {
    container.append(createPlanProgress(progress.done, total, !status.finished && !status.doneToday));
  }
  // Grupo de leitura deste plano: quantos já leram hoje (leva à tela do grupo).
  const groupStrip = createPlanGroupStrip(plan);
  if (groupStrip) container.append(groupStrip);

  const actions = planElement('div', 'plan-status-actions');
  if (['start', 'today', 'welcome-back'].includes(mood)) {
    const go = planElement('button', 'primary-button plan-main-button', mood === 'start' ? 'Começar a leitura →' : `Continuar no Dia ${dayNumber} →`);
    go.type = 'button';
    go.addEventListener('click', () => openPlanReading());
    actions.append(go);
  }
  if (mood === 'finished') {
    const next = planElement('button', 'primary-button plan-main-button', 'Escolher o próximo plano');
    next.type = 'button';
    next.addEventListener('click', () => showPlansCatalog());
    actions.append(next);
  }
  const more = planElement('button', 'text-button', 'Ver os dias');
  more.type = 'button';
  more.addEventListener('click', () => showPlanDetail(plan.id));
  actions.append(more);
  container.append(actions);
}

/**
 * Mostra a seção de planos: o catálogo ou a página de um plano.
 * @returns {void}
 */
function renderPlansView() {
  // Tela do grupo aberta (criar, convite ou o grupo): ela toma o lugar do catálogo e da página do plano.
  if (renderGroupPanel()) {
    elements.plansCatalog.hidden = true;
    elements.planDetail.hidden = true;
    return;
  }
  const detail = state.plans.detailId ? findPlan(state.plans.list, state.plans.detailId) : null;
  elements.plansCatalog.hidden = Boolean(detail);
  elements.planDetail.hidden = !detail;
  if (detail) renderPlanDetail(detail);
  else renderPlansCatalog();
}

/**
 * Catálogo: plano atual, destaque de Ano Novo e os grupos de planos.
 * @returns {void}
 */
function renderPlansCatalog() {
  const { list, data, loaded } = state.plans;
  elements.plansLoading.hidden = loaded && list.length > 0;
  elements.plansLoading.textContent = loaded ? 'Não foi possível carregar os planos agora. Confira a conexão e abra esta página de novo.' : 'Preparando os planos...';
  renderPlanStatusCard(elements.plansCurrent);
  renderYearHighlight();

  elements.plansGroups.replaceChildren();
  const today = planToday();
  const status = planStatus(data, list, today);
  const finishedIds = new Set(data.finished.map((item) => item.id));
  for (const group of PLAN_GROUPS) {
    const plans = list.filter((plan) => plan.group === group.id && isPlanAvailable(plan, today, data));
    if (!plans.length) continue;
    // Planos de época: o mais próximo da data primeiro.
    if (group.id === 'epoca') plans.sort((a, b) => (seasonWindow(a, today)?.anchor ?? '').localeCompare(seasonWindow(b, today)?.anchor ?? ''));
    const section = planElement('section', 'plans-group');
    const heading = planElement('h2', 'plans-group-title', group.title);
    heading.id = `plans-group-${group.id}`;
    section.setAttribute('aria-labelledby', heading.id);
    section.append(planElement('p', 'plans-group-eyebrow', group.eyebrow), heading);
    const rows = planElement('div', 'plans-group-list');
    for (const plan of plans) {
      const row = planElement('button', 'plan-row');
      row.type = 'button';
      const icon = planElement('span', `plan-icon is-${plan.tint}`);
      icon.append(createPlanIcon(plan.icon));
      const copy = planElement('span', 'plan-row-copy');
      copy.append(planElement('span', 'plan-row-title', plan.title), planElement('span', 'plan-row-meta', planRowMeta(plan, today)));
      row.append(icon, copy);
      const isActive = status?.plan.id === plan.id && !status.finished;
      if (isActive) row.append(planElement('span', 'plan-row-badge', status.waiting ? 'Marcado' : 'Lendo'));
      else if (finishedIds.has(plan.id)) row.append(planElement('span', 'plan-row-badge is-done', 'Concluído'));
      else row.append(createPlanIcon('chevron'));
      row.addEventListener('click', () => showPlanDetail(plan.id));
      rows.append(row);
    }
    section.append(rows);
    elements.plansGroups.append(section);
  }
}

/**
 * Destaque de fim de ano ("Bíblia em 2027", começando em 1º de janeiro).
 * @returns {void}
 */
function renderYearHighlight() {
  const today = planToday();
  const highlight = yearPlanHighlight(today);
  const plan = findPlan(state.plans.list, YEAR_PLAN_ID);
  const status = planStatus(state.plans.data, state.plans.list, today);
  const following = status?.plan.id === YEAR_PLAN_ID && !status.finished;
  elements.plansYear.hidden = !highlight || !plan || following;
  if (elements.plansYear.hidden) return;
  elements.plansYearEyebrow.textContent = highlight.startsOn ? 'COMEÇA EM 1º DE JANEIRO' : 'AINDA DÁ TEMPO';
  elements.plansYearTitle.textContent = `Bíblia em ${highlight.year}`;
  elements.plansYearText.textContent = highlight.startsOn
    ? `A Bíblia inteira em um ano, cerca de ${plan.minutesPerDay} minutos por dia. No dia 1º, a primeira leitura já estará esperando por você.`
    : `A Bíblia inteira em um ano, cerca de ${plan.minutesPerDay} minutos por dia. Comece hoje e siga no seu ritmo.`;
  elements.plansYearChips.replaceChildren(
    planElement('span', '', `${plan.days.length} dias`),
    planElement('span', '', `${plan.chapters.toLocaleString('pt-BR')} capítulos`),
    planElement('span', '', `${plan.minutesPerDay} min por dia`),
  );
  elements.plansYearStart.textContent = highlight.startsOn ? 'Quero começar em 1º de janeiro' : 'Começar hoje';
}

/**
 * Página de um plano: descrição, números, andamento, ações e a lista de dias.
 * @param {object} plan Plano.
 * @returns {void}
 */
function renderPlanDetail(plan) {
  const today = planToday();
  const { data } = state.plans;
  const progress = data.progress[plan.id] ?? null;
  const status = planStatus(data, state.plans.list, today);
  const isActive = status?.plan.id === plan.id;
  const total = plan.days.length;
  const finished = Boolean(progress) && progress.done >= total;

  elements.planInviteNote.hidden = state.plans.inviteId !== plan.id;
  elements.planDetailIcon.className = `plan-icon is-large is-${plan.tint}`;
  elements.planDetailIcon.replaceChildren(createPlanIcon(plan.icon));
  elements.planDetailEyebrow.textContent = plan.eyebrow.toUpperCase();
  elements.planDetailTitle.textContent = plan.title;
  elements.planDetailDescription.textContent = plan.description;
  const season = seasonWindow(plan, today);
  const ideal = idealStart(plan, today);
  elements.planDetailSeason.hidden = !season;
  if (season) {
    const start = ideal ? ideal.date : today;
    const lastDay = addPlanDays(start, total - 1);
    elements.planDetailSeason.textContent = ideal
      ? `${season.anchorName} em ${formatPlanDayMonth(season.anchor)}. Começando em ${formatPlanDayMonth(ideal.date)}${ideal.name ? ` (${ideal.name})` : ''}, o último dia cai em ${formatPlanDayMonth(lastDay)}.`
      : `${season.anchorName} em ${formatPlanDayMonth(season.anchor)}. Começando hoje, o último dia cai em ${formatPlanDayMonth(lastDay)}.`;
  }
  elements.planStatDays.textContent = String(total);
  elements.planStatMinutes.textContent = `${plan.minutesPerDay} min`;
  elements.planStatChapters.textContent = plan.chapters.toLocaleString('pt-BR');

  // Andamento (só para quem já começou).
  elements.planDetailProgress.hidden = !progress;
  if (progress) {
    const waiting = progress.startsOn && daysBetween(today, progress.startsOn) > 0;
    elements.planDetailProgressText.textContent = waiting ? `Começa em ${formatPlanDate(progress.startsOn)}.`
      : finished ? `Concluído: os ${total} dias foram lidos.`
        : `${progress.done} de ${total} dias lidos${isActive ? '' : ' (plano pausado)'}.`;
    fillPlanBar(elements.planDetailBar, progress.done, total);
  }

  // Botão principal conforme a situação.
  const button = elements.planDetailStart;
  // Plano de época ainda não começado: marcar para o dia ideal, com a opção de começar já.
  const canSchedule = Boolean(ideal) && (!progress || finished) && !isActive;
  elements.planDetailNow.hidden = !canSchedule;
  if (canSchedule) button.textContent = `Começar em ${formatPlanDayMonth(ideal.date)}`;
  else if (finished) button.textContent = 'Ler de novo do Dia 1';
  else if (isActive && status.waiting) button.textContent = 'Começar agora, sem esperar';
  else if (isActive) button.textContent = status.doneToday ? `Adiantar o Dia ${status.dayNumber}` : `Continuar no Dia ${status.dayNumber}`;
  else if (progress && progress.done > 0) button.textContent = `Retomar no Dia ${progress.done + 1}`;
  else button.textContent = 'Começar hoje';

  const link = planInviteLink(appBaseUrl(), plan.id);
  elements.planDetailInvite.href = `https://wa.me/?text=${encodeURIComponent(planInviteMessage(plan, link))}`;
  renderPlanGroupButton(plan);
  elements.planDetailRestart.hidden = !progress || progress.done === 0 || finished;
  elements.planDetailLeave.hidden = !isActive || finished;

  // Lista de dias: inteira nos planos curtos; nos longos, os dias em volta de onde a pessoa está.
  elements.planDaysTitle.textContent = `Os ${total} dias`;
  elements.planDetailPrint.href = planPrintLink(plan.id);
  const current = progress ? Math.min(progress.done, total - 1) : 0;
  // Planos de até um mês mostram todos os dias; os longos, só os dias em volta de onde a pessoa está.
  const expanded = state.plans.daysExpanded || total <= PLAN_SEGMENTS_MAX;
  const start = expanded ? 0 : Math.max(0, current - 1);
  const end = expanded ? total : Math.min(total, start + PLAN_DAYS_PREVIEW);
  elements.planDaysList.replaceChildren();
  for (let index = start; index < end; index += 1) {
    const day = plan.days[index];
    const done = Boolean(progress) && index < progress.done;
    const isNext = isActive && !finished && index === progress.done;
    const item = planElement('li', `plan-day-item${done ? ' is-done' : ''}${isNext ? ' is-next' : ''}`);
    const open = planElement('button', 'plan-day-open');
    open.type = 'button';
    open.append(planElement('span', 'plan-day-number', done ? '✓' : String(index + 1)));
    const copy = planElement('span', 'plan-day-copy');
    copy.append(planElement('span', 'plan-day-label', day.label));
    if (day.about) copy.append(planElement('span', 'plan-day-about', day.about));
    open.append(copy, planElement('span', 'plan-day-minutes', `${day.minutes} min`));
    open.setAttribute('aria-label', `Dia ${index + 1}: ${day.label}, ${day.minutes} minutos${done ? ', lido' : ''}${isNext ? ', próximo' : ''}`);
    open.addEventListener('click', () => openPlanDayReading(plan, index));
    item.append(open);
    elements.planDaysList.append(item);
  }
  elements.planDaysList.start = start + 1;
  elements.planDaysMore.hidden = expanded;
  elements.planDaysMore.textContent = `Ver os ${total} dias`;
}

/**
 * Abre a página de um plano (do catálogo, do cartão ou de um link de convite).
 * @param {string} planId Plano.
 * @param {{invite?: boolean}} [options] Veio de um convite.
 * @returns {void}
 */
function showPlanDetail(planId, { invite = false } = {}) {
  if (!findPlan(state.plans.list, planId)) return;
  state.group.panel = null;
  state.plans.detailId = planId;
  state.plans.daysExpanded = false;
  if (invite) state.plans.inviteId = planId;
  activateView('plan');
  window.scrollTo({ top: 0, behavior: 'auto' });
  elements.planDetailTitle.focus({ preventScroll: true });
}

/**
 * Volta ao catálogo de planos.
 * @returns {void}
 */
function showPlansCatalog() {
  state.group.panel = null;
  state.plans.detailId = null;
  activateView('plan');
  window.scrollTo({ top: 0, behavior: 'auto' });
}

/**
 * Confirma a troca quando já há outro plano em andamento (o andamento dele fica guardado).
 * @param {string} planId Plano novo.
 * @returns {boolean} true para seguir.
 */
function confirmPlanSwitch(planId) {
  const status = planStatus(state.plans.data, state.plans.list, planToday());
  if (!status || status.plan.id === planId || status.finished || status.progress.done === 0) return true;
  return window.confirm(`Trocar de plano? O andamento de "${status.plan.title}" (Dia ${status.dayNumber}) fica guardado e você pode voltar a ele quando quiser.`);
}

/**
 * Botão principal da página do plano: começar, continuar, retomar ou ler de novo.
 * @returns {Promise<void>}
 */
async function startPlanFromDetail({ now = false } = {}) {
  const plan = findPlan(state.plans.list, state.plans.detailId);
  if (!plan || !confirmPlanSwitch(plan.id)) return;
  const today = planToday();
  const progress = state.plans.data.progress[plan.id];
  // Plano de época antes do dia ideal: fica marcado para começar nesse dia.
  const ideal = idealStart(plan, today);
  const isActive = state.plans.data.activeId === plan.id;
  if (!now && ideal && (!progress || progress.done >= plan.days.length) && !isActive) {
    await savePlans(startPlan(state.plans.data, state.plans.list, plan.id, today, { startsOn: ideal.date }));
    showStatus(`Combinado! "${plan.title}" começa em ${formatPlanDayMonth(ideal.date)}.`);
    showPlansCatalog();
    return;
  }
  let next = state.plans.data;
  if (progress && (progress.done >= plan.days.length || (progress.startsOn && daysBetween(today, progress.startsOn) > 0))) {
    next = restartPlan(next, state.plans.list, plan.id, today);
  } else {
    next = startPlan(next, state.plans.list, plan.id, today);
  }
  await savePlans(next);
  await openPlanReading();
}

/**
 * Abre no leitor o capítulo de hoje do plano ativo (o primeiro ainda não lido do dia).
 * @returns {Promise<void>}
 */
async function openPlanReading() {
  const status = planStatus(state.plans.data, state.plans.list, planToday());
  if (!status?.day) {
    if (status) showPlanDetail(status.plan.id);
    return;
  }
  const reference = status.day.readings.find((ref) => !status.progress.partial.includes(ref)) ?? status.day.readings[0];
  await openPlanChapter(reference);
}

/**
 * Abre um capítulo no leitor, no topo do leitor.
 * @param {string} reference Capítulo ("MRK.4").
 * @returns {Promise<void>}
 */
async function openPlanChapter(reference) {
  const [bookId, chapter] = reference.split('.');
  if (!state.books.some((book) => book.id === bookId)) {
    showStatus('Não foi possível abrir a leitura agora. Confira a conexão e tente de novo.', true);
    return;
  }
  activateView('reader');
  if (await loadChapter(bookId, Number(chapter))) {
    elements.readerToolbar.scrollIntoView({ behavior: 'auto', block: 'start' });
  }
}

/**
 * Abre um dia qualquer da lista (para ler ou reler). Só o próximo dia conta como andamento.
 * @param {object} plan Plano.
 * @param {number} index Dia (0 = Dia 1).
 * @returns {Promise<void>}
 */
async function openPlanDayReading(plan, index) {
  const status = planStatus(state.plans.data, state.plans.list, planToday());
  const isNext = status?.plan.id === plan.id && status.dayNumber === index + 1;
  if (isNext) {
    await openPlanReading();
    return;
  }
  await openPlanChapter(plan.days[index].readings[0]);
}

/**
 * Barra do plano e cartão de fim do dia no leitor, quando o capítulo aberto é a leitura do plano.
 * @returns {void}
 */
function renderPlanReading() {
  const hide = () => {
    elements.planReadingBar.hidden = true;
    elements.planDayEnd.hidden = true;
  };
  if (!state.plans.loaded || state.globalSearch || state.searchMatches || !state.currentBookId || !state.currentVerses.length) {
    hide();
    return;
  }
  const reference = `${state.currentBookId}.${state.currentChapter}`;
  const context = readingContext(state.plans.data, state.plans.list, reference, planToday());
  if (!context) {
    hide();
    return;
  }
  const { plan, dayNumber, day, index, total, done } = context;
  const daysTotal = plan.days.length;
  elements.planReadingBar.hidden = false;
  elements.planReadingTitle.textContent = plan.title;
  elements.planReadingDay.textContent = `Dia ${dayNumber} de ${daysTotal}${total > 1 ? ` · ${index + 1} de ${total}` : ''}${done ? ' ✓' : ''}`;
  fillPlanBar(elements.planReadingProgress, done ? dayNumber : dayNumber - 1, daysTotal);

  elements.planDayEnd.hidden = false;
  elements.planDayEnd.classList.toggle('is-done', done);
  const remaining = total - context.read.length - (context.read.includes(reference) ? 0 : 1);
  elements.planDayEndSecondary.hidden = true;
  if (done) {
    elements.planDayEndTitle.textContent = `Dia ${dayNumber} concluído`;
    elements.planDayEndText.textContent = 'Leitura de hoje feita. Ela já conta para a sua ofensiva.';
    elements.planDayEndAction.textContent = 'Ver o plano';
    elements.planDayEndAction.dataset.action = 'detail';
  } else if (context.nextReading) {
    elements.planDayEndTitle.textContent = `Fim de ${planReferenceLabel(reference)}`;
    elements.planDayEndText.textContent = `${remaining === 1 ? 'Falta 1 capítulo' : `Faltam ${remaining} capítulos`} do Dia ${dayNumber}: ${day.label}.`;
    elements.planDayEndAction.textContent = `Próximo do dia: ${planReferenceLabel(context.nextReading)} →`;
    elements.planDayEndAction.dataset.action = 'next';
    elements.planDayEndAction.dataset.reference = context.nextReading;
    elements.planDayEndSecondary.hidden = false;
    elements.planDayEndSecondary.textContent = `Concluir o Dia ${dayNumber} agora`;
  } else {
    elements.planDayEndTitle.textContent = 'Fim da leitura de hoje';
    elements.planDayEndText.textContent = 'Chegando ao fim do capítulo, o dia fica marcado sozinho e conta para a sua ofensiva.';
    elements.planDayEndAction.textContent = `Concluir o Dia ${dayNumber}`;
    elements.planDayEndAction.dataset.action = 'complete';
  }
  const tomorrow = context.tomorrow;
  elements.planDayEndTomorrow.hidden = !tomorrow;
  if (tomorrow) {
    const notifyOn = state.notify.settings.enabled && state.plans.data.notifyMode === 'plan';
    elements.planDayEndTomorrow.textContent = `${done ? 'Amanhã' : 'Depois'}: ${tomorrow.label} · ${tomorrow.minutes} min.${notifyOn ? ` A notificação das ${formatNotifyTime(state.notify.settings.time)} já abre direto na leitura.` : ''}`;
  }
  renderPlanDayEndGroup(plan, done);
}

/**
 * Aplica o resultado de uma leitura ou conclusão: guarda, conta na ofensiva e comemora o fim do plano.
 * @param {{state: object, changed?: boolean, completedDay: number|null, finishedPlan: boolean}} result Resultado.
 * @returns {Promise<void>}
 */
async function applyPlanResult(result) {
  const planId = state.plans.data.activeId;
  await savePlans(result.state);
  if (result.completedDay) {
    // Concluir um dia do plano conta para a ofensiva de hoje (contar de novo no mesmo dia não faz nada).
    registerStreakReading();
    // E, se o plano é o do grupo de leitura, o grupo fica sabendo.
    reportGroupReading(planId, result.completedDay);
  }
  if (result.finishedPlan) openPlanDone(planId);
}

/**
 * Capítulo lido até o fim no leitor: entra no andamento do plano, se for a leitura de hoje.
 * @param {string} bookId Livro.
 * @param {number} chapter Capítulo.
 * @returns {void}
 */
function onPlanChapterRead(bookId, chapter) {
  if (!state.plans.loaded) return;
  const result = markPlanReading(state.plans.data, state.plans.list, `${bookId}.${chapter}`, planToday());
  if (result.changed) applyPlanResult(result);
}

/**
 * Botão do cartão de fim do dia.
 * @returns {Promise<void>}
 */
async function handlePlanDayEndAction() {
  const { action, reference } = elements.planDayEndAction.dataset;
  if (action === 'next' && reference) {
    await openPlanChapter(reference);
  } else if (action === 'complete') {
    await applyPlanResult(completeDay(state.plans.data, state.plans.list, planToday()));
  } else {
    const status = planStatus(state.plans.data, state.plans.list, planToday());
    if (status) showPlanDetail(status.plan.id);
  }
}

/**
 * Janela de plano concluído: cartão para compartilhar e sugestões do próximo plano.
 * @param {string} planId Plano concluído.
 * @returns {Promise<void>}
 */
async function openPlanDone(planId) {
  const plan = findPlan(state.plans.list, planId);
  if (!plan) return;
  const hours = plan.totalMinutes >= 90 ? `cerca de ${Math.round(plan.totalMinutes / 60)} horas` : plan.totalMinutes >= 50 ? 'cerca de 1 hora' : `cerca de ${plan.totalMinutes} minutos`;
  elements.planDoneTitle.textContent = `Você terminou ${plan.title}`;
  elements.planDoneText.textContent = `${plan.days.length} dias, ${plan.chapters.toLocaleString('pt-BR')} ${plan.chapters === 1 ? 'capítulo' : 'capítulos'} e ${hours} com a Palavra. Cada dia contou na sua ofensiva.`;
  const link = planInviteLink(appBaseUrl(), plan.id);
  elements.planDoneWhatsapp.href = `https://wa.me/?text=${encodeURIComponent(`Terminei "${plan.title}" na Bíblia Viva! Quer ler também? ${link}`)}`;

  // Próximos: planos disponíveis ainda não terminados, do mesmo grupo primeiro.
  const finished = new Set(state.plans.data.finished.map((item) => item.id));
  const today = planToday();
  const candidates = state.plans.list
    .filter((item) => item.id !== plan.id && !finished.has(item.id) && isPlanAvailable(item, today, state.plans.data))
    .sort((a, b) => Number(b.group === plan.group) - Number(a.group === plan.group));
  elements.planDoneNext.replaceChildren(...candidates.slice(0, 2).map((item) => {
    const row = planElement('button', 'plan-row');
    row.type = 'button';
    const icon = planElement('span', `plan-icon is-${item.tint}`);
    icon.append(createPlanIcon(item.icon));
    const copy = planElement('span', 'plan-row-copy');
    copy.append(planElement('span', 'plan-row-title', item.title), planElement('span', 'plan-row-meta', `${item.summary} · ${item.minutesPerDay} min por dia`));
    row.append(icon, copy, createPlanIcon('chevron'));
    row.addEventListener('click', () => {
      elements.planDoneDialog.close();
      showPlanDetail(item.id);
    });
    return row;
  }));

  elements.planDoneCard.hidden = true;
  elements.planDoneShare.hidden = true;
  elements.planDoneDownload.hidden = true;
  if (!elements.planDoneDialog.open) elements.planDoneDialog.showModal();
  try {
    const site = `${location.host}${location.pathname}`.replace(/\/$/, '');
    const { blob, file } = await createPlanDoneCard({ title: plan.title, days: plan.days.length, chapters: plan.chapters, date: today, site });
    if (state.plans.doneUrl) URL.revokeObjectURL(state.plans.doneUrl);
    state.plans.doneUrl = URL.createObjectURL(blob);
    state.plans.doneFile = file;
    elements.planDoneCard.src = state.plans.doneUrl;
    elements.planDoneCard.alt = `Cartão: concluí o plano ${plan.title}, ${plan.days.length} dias.`;
    elements.planDoneCard.hidden = false;
    elements.planDoneShare.hidden = !canShareImage(file);
    elements.planDoneDownload.hidden = false;
  } catch (error) {
    // Sem a imagem, o resto da janela continua valendo.
    console.info('[planos] Cartão de conclusão indisponível.', error.message);
  }
}

/**
 * Compartilha a imagem do plano concluído (onde o navegador permite).
 * @returns {Promise<void>}
 */
async function sharePlanDoneCard() {
  if (!state.plans.doneFile) return;
  try {
    await navigator.share({ files: [state.plans.doneFile], title: 'Plano concluído na Bíblia Viva' });
  } catch (error) {
    if (error?.name !== 'AbortError') showStatus('Não foi possível compartilhar a imagem. Tente baixar o cartão.', true);
  }
}

/**
 * Baixa a imagem do plano concluído.
 * @returns {void}
 */
function downloadPlanDoneCard() {
  if (!state.plans.doneUrl) return;
  const link = document.createElement('a');
  link.href = state.plans.doneUrl;
  link.download = 'biblia-viva-plano-concluido.png';
  link.click();
}

/**
 * Destaque de Ano Novo: marca a Bíblia em 1 ano para 1º de janeiro (ou começa hoje, em janeiro).
 * @returns {Promise<void>}
 */
async function startYearPlan() {
  const highlight = yearPlanHighlight(planToday());
  if (!highlight || !confirmPlanSwitch(YEAR_PLAN_ID)) return;
  const next = startPlan(state.plans.data, state.plans.list, YEAR_PLAN_ID, planToday(), { startsOn: highlight.startsOn });
  await savePlans(next);
  if (!highlight.startsOn) {
    await openPlanReading();
    return;
  }
  showStatus(`Combinado! A Bíblia em ${highlight.year} começa em 1º de janeiro.`);
  window.scrollTo({ top: 0, behavior: 'auto' });
}

/**
 * Escolha "O que a notificação traz" na folha da notificação, e o exemplo da notificação.
 * @returns {void}
 */
function renderNotifyContent() {
  const mode = state.plans.data.notifyMode;
  for (const input of document.querySelectorAll('input[name="notify-content"]')) {
    input.checked = input.value === mode;
  }
  const title = document.querySelector('.notify-preview-title');
  const body = document.querySelector('.notify-preview-body');
  if (!title || !body) return;
  const today = planToday();
  const note = state.plans.loaded
    ? planNotification(state.plans.data, state.plans.list, today) ?? planNotification(state.plans.data, state.plans.list, shiftDay(today, 1))
    : null;
  title.textContent = note ? note.title : 'Hora da Palavra';
  body.textContent = note ? note.body : '“O SENHOR é o meu pastor; nada me faltará.” Salmos 23:1';
}

/**
 * Liga os botões dos planos.
 * @returns {void}
 */
function bindPlanEvents() {
  elements.planBack.addEventListener('click', showPlansCatalog);
  elements.planDetailStart.addEventListener('click', () => startPlanFromDetail());
  elements.planDetailNow.addEventListener('click', () => startPlanFromDetail({ now: true }));
  elements.planDetailRestart.addEventListener('click', async () => {
    const plan = findPlan(state.plans.list, state.plans.detailId);
    if (!plan || !window.confirm(`Recomeçar "${plan.title}" do Dia 1?`)) return;
    await savePlans(restartPlan(state.plans.data, state.plans.list, plan.id, planToday()));
  });
  elements.planDetailLeave.addEventListener('click', async () => {
    await savePlans(leavePlan(state.plans.data));
  });
  elements.planDaysMore.addEventListener('click', () => {
    state.plans.daysExpanded = true;
    renderPlansView();
  });
  elements.plansYearStart.addEventListener('click', startYearPlan);
  elements.planReadingName.addEventListener('click', () => {
    const status = planStatus(state.plans.data, state.plans.list, planToday());
    if (status) showPlanDetail(status.plan.id);
  });
  elements.planDayEndAction.addEventListener('click', handlePlanDayEndAction);
  elements.planDayEndSecondary.addEventListener('click', async () => {
    await applyPlanResult(completeDay(state.plans.data, state.plans.list, planToday()));
  });
  elements.closePlanDone.addEventListener('click', () => elements.planDoneDialog.close());
  elements.planDoneShare.addEventListener('click', sharePlanDoneCard);
  elements.planDoneDownload.addEventListener('click', downloadPlanDoneCard);
  for (const input of document.querySelectorAll('input[name="notify-content"]')) {
    input.addEventListener('change', async () => {
      if (input.checked && NOTIFY_MODES.includes(input.value)) {
        await savePlans({ ...state.plans.data, notifyMode: input.value });
      }
    });
  }
}

/**
 * Link do plano no endereço (?plano= convite, ?leitura= notificação). Tira o parâmetro do endereço.
 * @returns {null|{kind: 'invite'|'reading', planId: string}} Link.
 */
function takePlanLink() {
  const link = parsePlanLink(globalThis.location?.search ?? '', state.plans.list);
  if (link) {
    try {
      globalThis.history?.replaceState(null, '', `${location.pathname}${location.hash}`);
    } catch {
      // Sem histórico: o parâmetro fica, sem problema.
    }
  }
  return link;
}

// ===========================================================================
// Grupo de leitura: amigos leem o mesmo plano, cada um no seu aparelho, e veem quem já leu hoje.
// O servidor é o mesmo Worker das notificações (rotas /grupos/..., banco D1).
// Regras em src/group.mjs e src/group-rules.mjs; conversa com o servidor em src/group-api.mjs;
// armazenamento (IndexedDB + localStorage) em src/group-store.mjs.
// Sem o servidor configurado em src/notify-config.mjs, nada do grupo aparece.
// ===========================================================================

/** Intervalo mínimo entre duas atualizações automáticas da tela do grupo (economiza o servidor). */
const GROUP_REFRESH_MS = 20000;
/** Último apelido usado: já vem preenchido no próximo grupo. */
const GROUP_NICKNAME_KEY = 'biblia-viva:grupo-apelido';
/** Desenhos usados no grupo (mesmo traço dos outros ícones do app). */
const GROUP_ICONS = {
  people: ['M5.8 8a3.2 3.2 0 1 0 6.4 0a3.2 3.2 0 1 0-6.4 0', 'M3 19.5c.6-3.3 3-5.3 6-5.3s5.4 2 6 5.3', 'M14.5 9a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0', 'M16.2 14.3c2.5.2 4.3 1.9 4.8 4.7'],
  check: ['M5 12.5l4.5 4.5L19 7.5'],
  heart: ['M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z'],
};

/**
 * Cliente do servidor dos grupos. Usa o endereço guardado com o grupo (onde a chave do membro vale);
 * sem grupo, o de src/notify-config.mjs.
 * @param {string} [server] Endereço do Worker.
 * @returns {Record<string, (body: object) => Promise<object>>} Rotas.
 */
function groupApi(server = state.group.data.servidor) {
  const base = isGroupServer(server) ? server.replace(/\/+$/, '') : notifyConfig.workerUrl.replace(/\/+$/, '');
  if (!state.group.clients.has(base)) state.group.clients.set(base, createGroupApi({ baseUrl: base }));
  return state.group.clients.get(base);
}

/**
 * Fuso horário do aparelho (o "hoje" do grupo é o do fuso de quem criou).
 * @returns {string} Fuso IANA.
 */
function groupTimeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Sao_Paulo';
  } catch {
    return 'America/Sao_Paulo';
  }
}

/**
 * Hoje, dia e fase do grupo, pelo relógio deste aparelho no fuso do grupo.
 * @param {object} [data] Estado do grupo.
 * @returns {{today: string, dia: number, fase: 'antes'|'lendo'|'terminado'}} Situação.
 */
function groupNow(data = state.group.data) {
  let today;
  try {
    today = dateInZone(Date.now(), data.grupo.fuso);
  } catch {
    today = planToday();
  }
  return { today, dia: daysBetweenKeys(data.grupo.inicio, today) + 1, fase: groupPhase(data.grupo, today) };
}

/**
 * A última tela do grupo, valendo só para hoje: de outro dia, ninguém aparece como lido.
 * @param {object} data Estado do grupo.
 * @param {{today: string, dia: number, fase: string}} now Situação de hoje.
 * @returns {object|null} Tela pronta para desenhar.
 */
function currentGroupView(data, now) {
  const view = data.visao;
  if (!view) return null;
  if (view.grupo?.hoje === now.today) return view;
  return {
    ...view,
    grupo: { ...view.grupo, hoje: now.today, dia: now.dia, fase: now.fase },
    membros: (view.membros ?? []).map((member) => ({ ...member, hoje: null })),
    amens: {},
    meusAmens: [],
    recebidos: [],
  };
}

/**
 * Hora local de uma leitura ("7:12").
 * @param {string} iso Instante.
 * @returns {string} Hora.
 */
function formatGroupTime(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('pt-BR', { hour: 'numeric', minute: '2-digit' }).format(date);
}

/**
 * Quando a tela guardada foi atualizada ("às 7:12" ou "em 18 de dezembro").
 * @param {string|null} iso Instante.
 * @returns {string} Texto.
 */
function formatGroupWhen(iso) {
  const date = new Date(iso ?? '');
  if (Number.isNaN(date.getTime())) return '';
  return dateKey(date) === planToday() ? `às ${formatGroupTime(iso)}` : `em ${formatPlanDayMonth(dateKey(date))}`;
}

/**
 * "começa hoje", "começa amanhã" ou "começa em 21 de dezembro".
 * @param {string} start Começo.
 * @param {string} today Hoje.
 * @returns {string} Texto.
 */
function groupStartText(start, today) {
  const label = startLabel(start, today, formatPlanDayMonth);
  return label === 'hoje' || label === 'amanhã' ? `começa ${label}` : `começa em ${label}`;
}

/**
 * Data curta de uma opção de começo ("21 de dez.").
 * @param {string} key Data.
 * @returns {string} Texto.
 */
function formatGroupStartDate(key) {
  const [year, month, day] = key.split('-').map(Number);
  return new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short' }).format(new Date(year, month - 1, day, 12));
}

/**
 * Último apelido usado neste aparelho.
 * @returns {string} Apelido ou vazio.
 */
function readLastNickname() {
  try {
    return localStorage.getItem(GROUP_NICKNAME_KEY) ?? '';
  } catch {
    return '';
  }
}

/**
 * Guarda o apelido para o próximo grupo.
 * @param {string} value Apelido.
 * @returns {void}
 */
function rememberNickname(value) {
  try {
    localStorage.setItem(GROUP_NICKNAME_KEY, value);
  } catch {
    // Sem armazenamento: o campo só não vem preenchido da próxima vez.
  }
}

/**
 * Ícone em SVG.
 * @param {keyof GROUP_ICONS} name Ícone.
 * @returns {SVGElement} Desenho.
 */
function groupIcon(name) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  for (const d of GROUP_ICONS[name]) {
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', d);
    svg.append(path);
  }
  return svg;
}

/**
 * Carrega o grupo guardado (localStorage na hora, IndexedDB em seguida) e liga as atualizações.
 * @returns {Promise<void>}
 */
function initializeGroup() {
  if (!isGroupServer(notifyConfig.workerUrl)) {
    state.group.ready = Promise.resolve();
    return state.group.ready;
  }
  state.group.enabled = true;
  state.group.ready = (async () => {
    state.group.data = normalizeGroupState(readGroupMirror());
    const fromDb = await readGroupDb();
    state.group.data = normalizeGroupState(newestGroupState(fromDb, readGroupMirror()));
    renderPlansEverywhere();
  })();
  // Atualiza ao abrir, quando a internet volta e quando o app volta para a tela.
  state.group.ready.then(() => refreshGroup());
  window.addEventListener('online', () => refreshGroup({ force: true }));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') refreshGroup();
  });
  return state.group.ready;
}

/**
 * Guarda o grupo (IndexedDB + localStorage) e redesenha o que depende dele.
 * @param {object} next Estado novo.
 * @returns {Promise<void>}
 */
async function saveGroup(next) {
  state.group.data = { ...next, updatedAt: new Date().toISOString() };
  renderPlansEverywhere();
  const saved = await writeGroupState(state.group.data);
  if (!saved.db && !saved.storage) {
    showStatus('O navegador não deixou salvar o grupo neste aparelho. Ele vale só enquanto esta página estiver aberta.', true);
  }
}

/**
 * Esquece o grupo neste aparelho (saiu, foi tirado ou o grupo foi apagado).
 * @param {string} [message] Aviso para mostrar.
 * @returns {Promise<void>}
 */
async function forgetGroup(message = '') {
  const group = state.group;
  if (group.panel === 'view' || group.panel === 'next') group.panel = null;
  group.data = emptyGroupState();
  group.justCreated = false;
  group.problem = null;
  if (elements.groupRenameDialog.open) elements.groupRenameDialog.close();
  if (elements.groupManageDialog.open) elements.groupManageDialog.close();
  renderPlansEverywhere();
  await writeGroupState(null);
  if (message) showStatus(message);
}

/**
 * Erro de acesso: a pessoa não está mais no grupo (foi tirada, ou o grupo foi apagado). Esquece o grupo.
 * @param {Error & {motivo?: string}} error Erro do servidor.
 * @returns {Promise<boolean>} true quando era isso.
 */
async function handleGroupAccessError(error) {
  if (error?.motivo !== 'sem-acesso' || !isInGroup(state.group.data)) return false;
  await forgetGroup(`Você não faz mais parte do grupo “${state.group.data.grupo.nome}”. O andamento do plano continua neste aparelho.`);
  return true;
}

/**
 * Manda as leituras guardadas na fila (feitas sem internet, ou ainda não enviadas).
 * @returns {Promise<void>} Rejeita com o erro que parou o envio (sem internet, por exemplo).
 */
function flushGroupReadings() {
  const group = state.group;
  if (group.flushing) return group.flushing;
  group.flushing = (async () => {
    if (!isInGroup(group.data) || !group.data.pendentes.length) return;
    const groupId = group.data.grupo.id;
    const done = [];
    let failure = null;
    for (const item of [...group.data.pendentes]) {
      if (group.data.grupo?.id !== groupId) break;
      try {
        await groupApi().ler({ ...groupCredentials(group.data), rodada: item.rodada, dia: item.dia });
        done.push(item);
      } catch (error) {
        // De outro plano do grupo (ou um dia que não existe mais): não vale mais, sai da fila.
        if (error.motivo === 'outra-rodada' || error.motivo === 'invalido') {
          done.push(item);
          continue;
        }
        failure = error;
        break;
      }
    }
    if (done.length && group.data.grupo?.id === groupId) await saveGroup(dropGroupReadings(group.data, done));
    if (failure) throw failure;
  })().finally(() => {
    group.flushing = null;
  });
  return group.flushing;
}

/**
 * Busca a tela do grupo no servidor (depois de mandar as leituras da fila).
 * @param {{force?: boolean}} [options] force: ignora o intervalo mínimo.
 * @returns {Promise<void>}
 */
function refreshGroup({ force = false } = {}) {
  const group = state.group;
  if (!group.enabled || !isInGroup(group.data)) return Promise.resolve();
  if (group.refreshing) return group.refreshing;
  if (!force && Date.now() - group.lastRefresh < GROUP_REFRESH_MS) return Promise.resolve();
  group.lastRefresh = Date.now();
  group.refreshing = (async () => {
    try {
      await flushGroupReadings();
      if (!isInGroup(group.data)) return;
      const groupId = group.data.grupo.id;
      const view = await groupApi().ver(groupCredentials(group.data));
      if (group.data.grupo?.id !== groupId) return;
      let next = applyGroupView(group.data, view, new Date().toISOString());
      // "Amém" novos pela sua leitura de hoje: um aviso só, sem repetir.
      const fresh = unseenAmens(next, view);
      if (fresh.ids.length) {
        showStreakToast(amenMessage(fresh.names));
        next = markAmensSeen(next, view.grupo.hoje, fresh.ids);
      }
      group.problem = null;
      await saveGroup(next);
    } catch (error) {
      if (!(await handleGroupAccessError(error))) {
        group.problem = error?.motivo ?? 'rede';
        renderPlansEverywhere();
      }
    } finally {
      group.refreshing = null;
    }
  })();
  return group.refreshing;
}

/**
 * Um dia do plano foi concluído: se é o plano do grupo, a leitura vai para o grupo
 * (na hora, ou quando a internet voltar).
 * @param {string} planId Plano em que o dia foi concluído.
 * @param {number} day Dia concluído.
 * @returns {Promise<void>}
 */
async function reportGroupReading(planId, day) {
  const data = state.group.data;
  if (!state.group.enabled || !isInGroup(data) || planId !== data.grupo.plano || needsPlanSync(data)) return;
  await saveGroup(queueGroupReading(data, day));
  await refreshGroup({ force: true });
}

/**
 * Andamento deste plano que vale continuar no grupo: já vinha sendo lido desde o começo do grupo
 * (quem sai e volta, por exemplo). Fora isso, no grupo o plano começa do Dia 1.
 * @param {object|undefined} progress Andamento do plano neste aparelho.
 * @param {object} plan Plano.
 * @param {string} start Começo do grupo.
 * @returns {boolean} true para manter.
 */
function keepsGroupProgress(progress, plan, start) {
  if (!progress || progress.done >= plan.days.length) return false;
  const today = planToday();
  const waiting = Boolean(progress.startsOn) && daysBetween(today, progress.startsOn) > 0;
  return !waiting && daysBetween(today, start) <= 0 && progress.startedAt >= start;
}

/**
 * Avisos antes de começar o plano do grupo: o plano atual fica guardado; o andamento deste recomeça.
 * @param {object} plan Plano do grupo.
 * @param {string} start Começo do grupo.
 * @returns {string[]} Avisos.
 */
function groupPlanNotes(plan, start) {
  const notes = [];
  const status = planStatus(state.plans.data, state.plans.list, planToday());
  if (status && status.plan.id !== plan.id && !status.finished && status.progress.done > 0) {
    notes.push(`Seu plano atual, “${status.plan.title}”, fica guardado no Dia ${status.dayNumber}: dá para voltar a ele quando quiser.`);
  }
  const progress = state.plans.data.progress[plan.id];
  if (progress && progress.done > 0 && progress.done < plan.days.length && !keepsGroupProgress(progress, plan, start)) {
    notes.push(`Você já leu ${progress.done} ${progress.done === 1 ? 'dia' : 'dias'} deste plano. No grupo, todo mundo começa do Dia 1, então esse andamento recomeça.`);
  }
  return notes;
}

/**
 * Prepara o plano deste aparelho para ler com o grupo: o plano do grupo fica ativo, do Dia 1
 * (marcado para a data de começo, se ela ainda não chegou).
 * @param {object} data Estado do grupo.
 * @returns {Promise<object>} Estado do grupo com a rodada marcada como preparada.
 */
async function alignPlanWithGroup(data) {
  await state.plans.ready;
  const plan = findPlan(state.plans.list, data.grupo.plano);
  // Plano que este aparelho não conhece (app desatualizado): fica para o botão "Começar junto".
  if (!plan) return data;
  const today = planToday();
  const progress = state.plans.data.progress[plan.id];
  let next;
  if (daysBetween(today, data.grupo.inicio) > 0) {
    next = startPlan(state.plans.data, state.plans.list, plan.id, today, { startsOn: data.grupo.inicio });
  } else if (keepsGroupProgress(progress, plan, data.grupo.inicio)) {
    next = startPlan(state.plans.data, state.plans.list, plan.id, today);
  } else {
    next = restartPlan(state.plans.data, state.plans.list, plan.id, today);
  }
  await savePlans(next);
  return { ...data, alinhado: data.grupo.rodada };
}

/**
 * Mostra uma tela do grupo dentro da seção de planos.
 * @param {'create'|'next'|'join'|'view'} panel Tela.
 * @returns {void}
 */
function showGroupPanel(panel) {
  state.group.panel = panel;
  activateView('plan');
  window.scrollTo({ top: 0, behavior: 'auto' });
  const heading = panel === 'view' ? elements.groupTitle : panel === 'join' ? elements.groupJoinTitle : elements.groupCreateTitle;
  heading.focus?.({ preventScroll: true });
}

/**
 * Abre a tela do grupo e busca a versão mais nova.
 * @returns {void}
 */
function openGroupView() {
  showGroupPanel('view');
  refreshGroup({ force: true });
}

/**
 * Desenha a tela do grupo aberta (chamada por renderPlansView).
 * @returns {boolean} false quando não há tela do grupo para mostrar (aí aparece o catálogo).
 */
function renderGroupPanel() {
  const group = state.group;
  let { panel } = group;
  if ((panel === 'view' || panel === 'next') && !isInGroup(group.data)) panel = null;
  if ((panel === 'create' || panel === 'next') && !findPlan(state.plans.list, group.createPlanId)) panel = null;
  if (panel === 'join' && !group.invite) panel = null;
  if (!group.enabled) panel = null;
  group.panel = panel;
  elements.groupCreate.hidden = panel !== 'create' && panel !== 'next';
  elements.groupJoin.hidden = panel !== 'join';
  elements.groupView.hidden = panel !== 'view';
  if (panel === 'create' || panel === 'next') renderGroupCreate();
  else if (panel === 'join') renderGroupJoin();
  else if (panel === 'view') renderGroupView();
  return Boolean(panel);
}

/**
 * Botão "Ler com amigos" na página do plano.
 * @param {object} plan Plano aberto.
 * @returns {void}
 */
function renderPlanGroupButton(plan) {
  const group = state.group;
  elements.planDetailGroup.hidden = !group.enabled;
  if (!group.enabled) return;
  let action = 'create';
  let label = 'Ler com amigos num grupo';
  if (isInGroup(group.data)) {
    const { grupo } = group.data;
    if (grupo.plano !== plan.id && grupo.dono && groupNow().fase !== 'lendo') {
      action = 'next';
      label = `Ler este plano com o grupo ${grupo.nome}`;
    } else {
      action = 'view';
      label = `Ver o grupo ${grupo.nome}`;
    }
  }
  elements.planDetailGroup.dataset.action = action;
  elements.planDetailGroupLabel.textContent = label;
}

/**
 * Abre a tela de criar um grupo (ou de escolher o próximo plano do grupo).
 * @param {string} planId Plano.
 * @param {'create'|'next'} mode Criar ou próximo plano.
 * @returns {void}
 */
function openGroupCreate(planId, mode) {
  const group = state.group;
  group.createPlanId = planId;
  group.startChoice = 'amanha';
  group.startKey = '';
  group.busy = false;
  showGroupError(elements.groupCreateError, '');
  if (mode === 'create' && !elements.groupNickname.value) elements.groupNickname.value = readLastNickname();
  showGroupPanel(mode);
}

/**
 * Opções de começo: hoje, amanhã, a próxima segunda e, nos planos de época, o dia ideal.
 * @param {object} plan Plano.
 * @returns {Array<{id: string, label: string, date: string}>} Opções.
 */
function groupStartOptionsFor(plan) {
  const today = planToday();
  const choices = groupStartChoices(today);
  const ideal = idealStart(plan, today);
  const ahead = ideal ? daysBetween(today, ideal.date) : 0;
  if (ideal && ahead > 1 && ahead <= GROUP_START_MAX_AHEAD && !choices.some((choice) => choice.date === ideal.date)) {
    choices.push({ id: 'ideal', label: ideal.name || 'Dia ideal', date: ideal.date });
  }
  return choices;
}

/**
 * Mostra (ou limpa) o erro de um formulário, marcando o campo com problema.
 * @param {HTMLElement} target Parágrafo do erro.
 * @param {string} message Erro (vazio limpa).
 * @param {HTMLInputElement|null} [input] Campo com problema.
 * @returns {void}
 */
function showGroupError(target, message, input = null) {
  target.textContent = message;
  target.hidden = !message;
  for (const field of [elements.groupName, elements.groupNickname, elements.groupJoinNickname, elements.groupRenameInput]) {
    field.removeAttribute('aria-invalid');
    field.parentElement?.classList?.toggle('is-invalid', false);
  }
  if (input && message) {
    input.setAttribute('aria-invalid', 'true');
    input.parentElement?.classList?.toggle('is-invalid', true);
    input.focus?.();
  }
}

/**
 * Tela de criar o grupo (mode "create") ou de escolher o próximo plano dele (mode "next").
 * @returns {void}
 */
function renderGroupCreate() {
  const group = state.group;
  const plan = findPlan(state.plans.list, group.createPlanId);
  const next = group.panel === 'next';
  const nome = group.data.grupo?.nome ?? '';
  elements.groupCreateBackLabel.textContent = 'Voltar ao plano';
  elements.groupCreateEyebrow.textContent = next ? 'PRÓXIMO PLANO DO GRUPO' : 'LER COM AMIGOS';
  elements.groupCreateTitle.textContent = next ? `O próximo plano de ${nome}` : 'Crie um grupo de leitura';
  elements.groupCreateIntro.textContent = next
    ? 'O grupo continua o mesmo, com as mesmas pessoas. Todo mundo vê o plano novo na tela do grupo e começa junto.'
    : 'Todo mundo lê o mesmo capítulo no mesmo dia. Cada um vê quem já leu hoje e pode mandar um Amém para os outros.';
  elements.groupCreatePlanIcon.className = `plan-icon is-${plan.tint}`;
  elements.groupCreatePlanIcon.replaceChildren(createPlanIcon(plan.icon));
  elements.groupCreatePlanTitle.textContent = plan.title;
  elements.groupCreatePlanMeta.textContent = `${plan.days.length} ${plan.days.length === 1 ? 'dia' : 'dias'} · cerca de ${plan.minutesPerDay} min por dia`;
  elements.groupNameField.hidden = next;
  elements.groupNicknameField.hidden = next;

  // Opções de começo (só redesenha quando mudam, para não tirar o foco de quem está escolhendo).
  const choices = groupStartOptionsFor(plan);
  if (!choices.some((choice) => choice.id === group.startChoice)) group.startChoice = choices[1].id;
  const key = `${plan.id}|${choices.map((choice) => choice.date).join(',')}`;
  if (group.startKey !== key) {
    group.startKey = key;
    elements.groupStartOptions.replaceChildren(...choices.map((choice) => {
      const option = planElement('label', 'group-start-option');
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = 'group-start';
      input.value = choice.id;
      input.checked = choice.id === group.startChoice;
      option.append(input, planElement('strong', '', choice.label), planElement('span', '', formatGroupStartDate(choice.date)));
      return option;
    }));
  }
  const start = choices.find((choice) => choice.id === group.startChoice) ?? choices[0];
  const notes = groupPlanNotes(plan, start.date);
  elements.groupCreateWarning.hidden = !notes.length;
  elements.groupCreateWarning.textContent = notes.join(' ');
  elements.groupCreateSubmit.disabled = group.busy;
  elements.groupCreateSubmit.textContent = group.busy
    ? (next ? 'Salvando...' : 'Criando o grupo...')
    : (next ? 'Começar este plano com o grupo' : 'Criar grupo e convidar');
}

/**
 * Cria o grupo, ou troca o plano dele (quem criou, depois que o plano anterior terminou).
 * @param {SubmitEvent} event Envio do formulário.
 * @returns {Promise<void>}
 */
async function submitGroupCreate(event) {
  event.preventDefault();
  const group = state.group;
  const mode = group.panel;
  const plan = findPlan(state.plans.list, group.createPlanId);
  if (group.busy || !plan || (mode !== 'create' && mode !== 'next')) return;
  const start = groupStartOptionsFor(plan).find((choice) => choice.id === group.startChoice) ?? groupStartOptionsFor(plan)[1];
  const planFields = { plano: plan.id, titulo: plan.title, dias: plan.days.length, inicio: start.date };
  let name = null;
  let nickname = null;
  if (mode === 'create') {
    name = validateGroupName(elements.groupName.value);
    if (!name.ok) {
      showGroupError(elements.groupCreateError, name.error, elements.groupName);
      return;
    }
    nickname = validateNickname(elements.groupNickname.value);
    if (!nickname.ok) {
      showGroupError(elements.groupCreateError, nickname.error, elements.groupNickname);
      return;
    }
  }
  showGroupError(elements.groupCreateError, '');
  group.busy = true;
  renderGroupCreate();
  try {
    let next;
    if (mode === 'create') {
      const response = await groupApi(notifyConfig.workerUrl).criar({ nome: name.value, ...planFields, fuso: groupTimeZone(), apelido: nickname.value });
      rememberNickname(nickname.value);
      next = joinedGroupState(notifyConfig.workerUrl, response);
    } else {
      const response = await groupApi().plano({ ...groupCredentials(group.data), ...planFields });
      next = withGroupInfo(group.data, response.grupo);
    }
    next = await alignPlanWithGroup(next);
    group.busy = false;
    group.justCreated = mode === 'create';
    elements.groupName.value = '';
    await saveGroup(next);
    showGroupPanel('view');
    if (mode === 'next') showStatus(`Combinado! O grupo vai ler “${plan.title}”. Todo mundo vê o plano novo na tela do grupo.`);
    refreshGroup({ force: true });
  } catch (error) {
    group.busy = false;
    if (await handleGroupAccessError(error)) return;
    renderGroupCreate();
    const field = error.motivo === 'nome' ? elements.groupName : error.motivo === 'apelido' ? elements.groupNickname : null;
    showGroupError(elements.groupCreateError, error.message || 'Não foi possível salvar agora. Tente de novo.', field);
  }
}

/**
 * Abre um convite (?grupo=CÓDIGO): mostra o grupo e pede o apelido.
 * @param {string} code Código do convite.
 * @returns {Promise<void>}
 */
async function openGroupInvite(code) {
  const group = state.group;
  await Promise.all([state.plans.ready, group.ready]);
  if (!group.enabled) {
    showStatus('Este é um convite para um grupo de leitura, mas os grupos ainda não estão ligados neste app.', true);
    return;
  }
  if (isInGroup(group.data) && group.data.grupo.codigo === code) {
    openGroupView();
    return;
  }
  const invite = { codigo: code, info: null, error: '', loading: true };
  group.invite = invite;
  group.busy = false;
  showGroupError(elements.groupJoinError, '');
  if (!elements.groupJoinNickname.value) elements.groupJoinNickname.value = readLastNickname();
  showGroupPanel('join');
  try {
    invite.info = await groupApi(notifyConfig.workerUrl).convite({ codigo: code });
  } catch (error) {
    invite.error = error.message || 'Não foi possível abrir o convite agora. Tente de novo.';
  }
  invite.loading = false;
  if (group.invite === invite && state.activeView === 'plan') renderPlansView();
}

/**
 * Tela do convite.
 * @returns {void}
 */
function renderGroupJoin() {
  const group = state.group;
  const invite = group.invite;
  const info = invite.info;
  elements.groupJoinLoading.hidden = Boolean(info);
  elements.groupJoinLoading.textContent = invite.loading ? 'Abrindo o convite...' : invite.error;
  elements.groupJoinContent.hidden = !info;
  elements.groupJoinCancel.textContent = info ? 'Agora não' : 'Ver os planos';
  if (!info) return;
  const plan = findPlan(state.plans.list, info.plano);
  const when = info.fase === 'antes' ? `O grupo ${groupStartText(info.inicio, info.hoje)}.`
    : info.fase === 'lendo' ? `O grupo está no Dia ${info.dia} de ${info.dias}.`
      : 'O grupo terminou este plano e logo escolhe o próximo.';
  elements.groupJoinTitle.textContent = info.nome;
  elements.groupJoinText.textContent = `Um grupo para ler “${info.titulo}” juntos, cada um no seu celular. ${when}`;
  elements.groupJoinDays.textContent = String(info.dias);
  elements.groupJoinMinutes.textContent = plan ? `${plan.minutesPerDay} min` : '–';
  elements.groupJoinPeople.textContent = String(info.total);
  elements.groupJoinPeopleLabel.textContent = info.total === 1 ? 'pessoa' : 'pessoas';
  elements.groupJoinMembers.hidden = !info.membros.length;
  elements.groupJoinMembers.textContent = `Já ${info.membros.length === 1 ? 'está' : 'estão'} no grupo: ${joinNames(info.membros, 4)}.`;

  // Quando não dá para entrar, a explicação toma o lugar do formulário.
  let blocked = '';
  if (isInGroup(group.data)) blocked = `Você já está no grupo “${group.data.grupo.nome}”. Cada aparelho fica em um grupo por vez: para entrar neste, saia do outro primeiro (em Opções do grupo).`;
  else if (!plan) blocked = 'Este aparelho ainda não tem o plano deste grupo. Atualize o app e abra o convite de novo.';
  else if (!info.aberto) blocked = 'Este grupo não está aceitando pessoas novas agora. Peça para quem criou o grupo abrir o convite.';
  else if (info.cheio) blocked = `Este grupo já tem ${GROUP_MAX_MEMBERS} pessoas, o máximo de um grupo.`;
  elements.groupJoinUnavailable.hidden = !blocked;
  elements.groupJoinUnavailable.textContent = blocked;
  elements.groupJoinForm.hidden = Boolean(blocked);
  if (blocked) return;
  const notes = info.fase === 'terminado' ? [] : groupPlanNotes(plan, info.inicio);
  if (info.fase === 'lendo' && info.dia > 1) notes.unshift(`O grupo já está no Dia ${info.dia}. Você começa do Dia 1 e lê no seu ritmo; ninguém aparece como atrasado.`);
  elements.groupJoinWarning.hidden = !notes.length;
  elements.groupJoinWarning.textContent = notes.join(' ');
  elements.groupJoinSubmit.disabled = group.busy;
  elements.groupJoinSubmit.textContent = group.busy ? 'Entrando...' : 'Entrar no grupo';
}

/**
 * Entra no grupo do convite.
 * @param {SubmitEvent} event Envio do formulário.
 * @returns {Promise<void>}
 */
async function submitGroupJoin(event) {
  event.preventDefault();
  const group = state.group;
  const invite = group.invite;
  if (group.busy || !invite?.info || isInGroup(group.data)) return;
  const nickname = validateNickname(elements.groupJoinNickname.value);
  if (!nickname.ok) {
    showGroupError(elements.groupJoinError, nickname.error, elements.groupJoinNickname);
    return;
  }
  showGroupError(elements.groupJoinError, '');
  group.busy = true;
  renderGroupJoin();
  try {
    const response = await groupApi(notifyConfig.workerUrl).entrar({ codigo: invite.codigo, apelido: nickname.value });
    rememberNickname(nickname.value);
    let next = joinedGroupState(notifyConfig.workerUrl, response);
    // Grupo com o plano terminado: espera o próximo plano, sem mexer no plano deste aparelho.
    next = response.grupo?.fase === 'terminado' ? { ...next, alinhado: next.grupo.rodada } : await alignPlanWithGroup(next);
    group.busy = false;
    group.invite = null;
    group.justCreated = false;
    await saveGroup(next);
    showGroupPanel('view');
    showStreakToast(`Você entrou no grupo ${next.grupo.nome}`);
    refreshGroup({ force: true });
  } catch (error) {
    group.busy = false;
    if (error.motivo === 'grupo-cheio') invite.info = { ...invite.info, cheio: true };
    if (error.motivo === 'convites-fechados') invite.info = { ...invite.info, aberto: false };
    renderGroupJoin();
    if (error.motivo !== 'grupo-cheio' && error.motivo !== 'convites-fechados') {
      const field = error.motivo === 'apelido' || error.motivo === 'apelido-em-uso' ? elements.groupJoinNickname : null;
      showGroupError(elements.groupJoinError, error.message || 'Não foi possível entrar agora. Tente de novo.', field);
    }
  }
}

/**
 * Cartão de cima da tela do grupo: o plano novo para começar junto, ou o seu plano diferente do grupo.
 * @param {object} data Estado do grupo.
 * @param {{today: string, dia: number, fase: string}} now Situação de hoje.
 * @param {object|null} plan Plano do grupo.
 * @returns {null|{title: string, text: string, action: string, kind: 'align'|'resume'}} Cartão.
 */
function groupSyncCard(data, now, plan) {
  const { grupo } = data;
  if (now.fase === 'terminado') return null;
  if (!plan) {
    return needsPlanSync(data)
      ? { title: `O grupo vai ler “${grupo.titulo}”`, text: 'Este aparelho ainda não tem esse plano. Atualize o app para começar junto.', action: '', kind: 'align' }
      : null;
  }
  const progress = state.plans.data.progress[plan.id];
  if (needsPlanSync(data) || !progress) {
    return {
      title: now.fase === 'antes' ? `O grupo vai ler “${grupo.titulo}”` : `O grupo está lendo “${grupo.titulo}”`,
      text: now.fase === 'antes'
        ? `O plano ${groupStartText(grupo.inicio, now.today)}. Toque abaixo e ele fica marcado aqui também.`
        : `O grupo está no Dia ${now.dia}. Você começa do Dia 1 e lê no seu ritmo.`,
      action: 'Começar junto',
      kind: 'align',
    };
  }
  if (state.plans.data.activeId !== plan.id && progress.done < plan.days.length) {
    return {
      title: 'Você está lendo outro plano',
      text: `O plano do grupo, “${grupo.titulo}”, ficou guardado${progress.done ? ` no Dia ${progress.done + 1}` : ''}. Volte a ele para a sua leitura aparecer no grupo.`,
      action: 'Voltar ao plano do grupo',
      kind: 'resume',
    };
  }
  return null;
}

/**
 * Tela do grupo: hoje, quem já leu, "Amém", os últimos dias, convite e opções.
 * @returns {void}
 */
function renderGroupView() {
  const group = state.group;
  const data = group.data;
  const { grupo } = data;
  const now = groupNow(data);
  const view = currentGroupView(data, now);
  const plan = findPlan(state.plans.list, grupo.plano);
  const members = view?.membros ?? [];
  const total = members.length;

  elements.groupCreated.hidden = !group.justCreated;
  elements.groupTitle.textContent = grupo.nome;
  elements.groupMeta.textContent = `${grupo.titulo}${total ? ` · ${total} ${total === 1 ? 'pessoa' : 'pessoas'}` : ''}`;

  // Sem conexão ou limite do servidor: mostra o que estava guardado, dizendo de quando é.
  let notice = '';
  if (group.problem === 'limite') notice = 'O servidor dos grupos chegou ao limite de uso de hoje. A tela volta a atualizar mais tarde.';
  else if (group.problem) notice = data.visao ? `Sem conexão com o grupo agora. Mostrando como estava ${formatGroupWhen(data.visaoEm)}.` : 'Sem conexão com o grupo agora. Confira a internet e abra esta tela de novo.';
  if (group.problem && data.pendentes.length) notice += ' A sua leitura vai para o grupo assim que a conexão voltar.';
  elements.groupOffline.hidden = !notice;
  elements.groupOffline.textContent = notice;

  // Plano novo do grupo, ou o seu plano diferente do grupo.
  const sync = groupSyncCard(data, now, plan);
  elements.groupSync.hidden = !sync;
  if (sync) {
    elements.groupSyncTitle.textContent = sync.title;
    elements.groupSyncText.textContent = sync.text;
    elements.groupSyncAction.hidden = !sync.action;
    elements.groupSyncAction.textContent = sync.action;
    elements.groupSyncAction.dataset.kind = sync.kind;
    elements.groupSyncAction.disabled = group.busy;
  }

  // Hoje.
  const status = planStatus(state.plans.data, state.plans.list, planToday());
  const mine = status && status.plan.id === grupo.plano && !needsPlanSync(data) ? status : null;
  let eyebrow;
  let title;
  let text;
  let action = null;
  if (now.fase === 'antes') {
    eyebrow = groupStartText(grupo.inicio, now.today).toUpperCase();
    title = grupo.titulo;
    text = 'No Dia 1, todo mundo começa junto. Até lá, chame quem vai ler com você.';
  } else if (now.fase === 'lendo') {
    eyebrow = `HOJE · DIA ${now.dia} DE ${grupo.dias} DO GRUPO`;
    if (!mine) {
      title = plan?.days[now.dia - 1]?.label ?? grupo.titulo;
      text = 'Comece junto pelo botão acima para a sua leitura aparecer no grupo.';
    } else if (mine.finished) {
      title = 'Você terminou o plano ✓';
      text = 'Agora é acompanhar o grupo e mandar um Amém para quem leu.';
    } else if (mine.doneToday) {
      title = 'Você já leu hoje ✓';
      text = `Amanhã: ${mine.day.label} · cerca de ${mine.day.minutes} min.`;
    } else {
      title = mine.day.label;
      text = `Seu Dia ${mine.dayNumber} · cerca de ${mine.day.minutes} min.${mine.dayNumber !== now.dia ? ` O grupo está no Dia ${now.dia}: cada um no seu ritmo.` : ''}`;
      action = { label: mine.progress.done === 0 && !mine.progress.partial.length ? 'Começar a leitura →' : 'Ler agora →', kind: 'read' };
    }
  } else {
    eyebrow = 'PLANO CONCLUÍDO';
    title = `O grupo terminou ${grupo.titulo}`;
    text = grupo.dono
      ? 'Escolha o próximo plano para continuarem juntos. O grupo continua o mesmo.'
      : 'Quem criou o grupo pode escolher o próximo plano. Ele aparece aqui para você começar junto.';
    if (grupo.dono) action = { label: 'Escolher o próximo plano', kind: 'next' };
  }
  elements.groupTodayEyebrow.textContent = eyebrow;
  elements.groupTodayTitle.textContent = title;
  elements.groupTodayText.textContent = text;
  elements.groupTodayAction.hidden = !action;
  if (action) {
    elements.groupTodayAction.textContent = action.label;
    elements.groupTodayAction.dataset.kind = action.kind;
  }

  renderGroupMembers(view, now, total);
  renderGroupDays(view, now, total);
  renderGroupInvite(data, now, plan, total);

  // Opções.
  elements.groupRenameCurrent.textContent = data.membro.apelido;
  elements.groupToggleInvites.hidden = !grupo.dono;
  elements.groupToggleInvites.textContent = grupo.aberto ? 'Parar de aceitar pessoas novas' : 'Voltar a aceitar pessoas novas';
  elements.groupManage.hidden = !grupo.dono || total < 2;
  for (const button of [elements.groupRename, elements.groupToggleInvites, elements.groupManage, elements.groupLeave]) {
    button.disabled = group.optionBusy;
  }
  elements.groupOptionsNote.textContent = grupo.dono
    ? 'Se você sair, quem entrou primeiro depois de você passa a cuidar do grupo. Ao sair, o seu apelido e as suas leituras somem do grupo.'
    : 'Quem criou o grupo pode tirar alguém e parar de aceitar pessoas novas. Ao sair, o seu apelido e as suas leituras somem do grupo.';
}

/**
 * Lista "Hoje no grupo" (ou "Quem está no grupo", antes do começo e depois do fim).
 * @param {object|null} view Tela de hoje.
 * @param {{fase: string}} now Situação de hoje.
 * @param {number} total Pessoas no grupo.
 * @returns {void}
 */
function renderGroupMembers(view, now, total) {
  const reading = now.fase === 'lendo';
  const summary = groupTodaySummary(view);
  elements.groupMembersTitle.textContent = reading ? 'HOJE NO GRUPO' : 'QUEM ESTÁ NO GRUPO';
  elements.groupMembersCount.textContent = !view ? '' : reading ? summary.text : `${total} de ${GROUP_MAX_MEMBERS} pessoas`;
  elements.groupMembersBar.hidden = !reading || !view;
  if (reading && view) {
    elements.groupMembersBar.setAttribute('aria-label', `${summary.read} de ${summary.total} pessoas já leram hoje`);
    elements.groupMembersBar.replaceChildren(...Array.from({ length: Math.min(total, GROUP_MAX_MEMBERS) }, (_, index) => planElement('span', index < summary.read ? 'is-read' : '')));
  }
  elements.groupMembersNote.textContent = now.fase === 'antes'
    ? 'Quando o plano começar, aqui aparece quem já leu cada dia. Ninguém aparece como atrasado.'
    : 'Ninguém aparece como atrasado. Quem perde um dia continua de onde parou; o grupo só mostra quem já leu.';
  if (!view) {
    elements.groupMembers.replaceChildren(planElement('li', 'group-help', state.group.problem ? 'Sem conexão para mostrar quem está no grupo.' : 'Carregando quem está no grupo...'));
    return;
  }
  const busy = state.group.amenBusy;
  elements.groupMembers.replaceChildren(...groupMemberRows(view, formatGroupTime).map((row) => {
    const item = planElement('li', `group-member${row.read ? ' is-read' : ''}`);
    const avatar = planElement('span', `group-avatar tone-${row.tone}`, row.initial);
    avatar.setAttribute('aria-hidden', 'true');
    const copy = planElement('span', 'group-member-copy');
    const name = planElement('span', 'group-member-name', row.apelido);
    if (row.self) name.append(' ', planElement('small', '', '(você)'));
    const status = planElement('span', 'group-member-status');
    if (row.read) status.append(groupIcon('check'));
    status.append(row.status);
    copy.append(name, status);
    item.append(avatar, copy);
    if (row.canAmen) {
      const amen = planElement('button', 'group-amen');
      amen.type = 'button';
      amen.setAttribute('aria-pressed', String(row.amenMine));
      amen.setAttribute('aria-label', `Amém para ${row.apelido}${row.amenCount ? ` (${row.amenCount} ${row.amenCount === 1 ? 'Amém' : 'Améns'})` : ''}`);
      amen.disabled = busy.has(row.id);
      amen.append(groupIcon('heart'), row.amenCount ? `Amém · ${row.amenCount}` : 'Amém');
      amen.addEventListener('click', () => toggleGroupAmen(row.id));
      item.append(amen);
    } else if (row.self && row.amenCount) {
      const received = planElement('span', 'group-amen-received');
      received.setAttribute('aria-label', `${row.amenCount} ${row.amenCount === 1 ? 'Amém' : 'Améns'} pela sua leitura`);
      received.append(groupIcon('heart'), String(row.amenCount));
      item.append(received);
    }
    return item;
  }));
}

/**
 * "Os dias até aqui": quantos leram cada um dos últimos dias.
 * @param {object|null} view Tela de hoje.
 * @param {{dia: number, fase: string}} now Situação de hoje.
 * @param {number} total Pessoas no grupo.
 * @returns {void}
 */
function renderGroupDays(view, now, total) {
  const days = now.fase === 'antes' || !view ? [] : (view.dias ?? []);
  elements.groupDaysSection.hidden = !days.length;
  elements.groupDays.replaceChildren(...days.map((day) => {
    const row = planElement('div', 'group-day-row');
    const share = total ? Math.min(100, Math.round((day.leram / total) * 100)) : 0;
    const track = planElement('span', 'group-day-track');
    track.setAttribute('aria-hidden', 'true');
    const fill = planElement('span', 'group-day-fill');
    fill.style.width = `${share}%`;
    track.append(fill);
    row.append(
      planElement('span', 'group-day-label', `Dia ${day.dia}${day.dia === now.dia ? ' · hoje' : ''}`),
      track,
      planElement('span', 'group-day-count', `${day.leram}/${total}`),
    );
    row.setAttribute('aria-label', `Dia ${day.dia}: ${day.leram} de ${total} leram`);
    return row;
  }));
}

/**
 * Convite: WhatsApp e copiar o link (somem com o convite fechado ou o grupo cheio).
 * @param {object} data Estado do grupo.
 * @param {{today: string, fase: string}} now Situação de hoje.
 * @param {object|null} plan Plano do grupo.
 * @param {number} total Pessoas no grupo.
 * @returns {void}
 */
function renderGroupInvite(data, now, plan, total) {
  const { grupo } = data;
  const full = total >= GROUP_MAX_MEMBERS;
  const open = grupo.aberto && !full;
  const link = groupInviteLink(appBaseUrl(), grupo.codigo);
  elements.groupInviteText.hidden = !grupo.aberto;
  elements.groupInviteText.textContent = full
    ? `O grupo está completo: ${GROUP_MAX_MEMBERS} pessoas.`
    : `Quem abrir o link escolhe um apelido e entra. ${total ? `${total} de ${GROUP_MAX_MEMBERS} pessoas até agora.` : `Cabem até ${GROUP_MAX_MEMBERS} pessoas.`}`;
  elements.groupInviteWhatsapp.hidden = !open;
  elements.groupInviteCopy.hidden = !open;
  elements.groupInviteClosed.hidden = grupo.aberto;
  const quando = now.fase === 'antes' ? startLabel(grupo.inicio, now.today, formatPlanDayMonth) : '';
  const message = groupInviteMessage({ nome: grupo.nome, titulo: grupo.titulo, dias: grupo.dias, minutos: plan?.minutesPerDay ?? 10, quando, link });
  elements.groupInviteWhatsapp.href = `https://wa.me/?text=${encodeURIComponent(message)}`;
  elements.groupInviteCopy.dataset.link = link;
}

/**
 * Grupo que está lendo um plano: o nome e quantos já leram hoje.
 * @param {object} plan Plano.
 * @returns {{name: string, today: string}|null} Dados (today vazio quando não dá para saber), ou null
 *   quando o plano não é o do grupo.
 */
function planGroupInfo(plan) {
  const data = state.group.data;
  if (!state.group.enabled || !isInGroup(data) || data.grupo.plano !== plan.id) return null;
  const now = groupNow(data);
  const view = currentGroupView(data, now);
  return { name: data.grupo.nome, today: view && now.fase === 'lendo' ? groupTodaySummary(view).text : '' };
}

/**
 * Faixa do grupo no cartão do plano ("Grupo Célula da quinta · 3 de 5 já leram hoje").
 * @param {object} plan Plano do cartão.
 * @returns {HTMLElement|null} Botão, ou null quando o plano não é o do grupo.
 */
function createPlanGroupStrip(plan) {
  const group = planGroupInfo(plan);
  if (!group) return null;
  const text = `Grupo ${group.name}${group.today ? ` · ${group.today}` : ''}`;
  const button = planElement('button', 'plan-status-group');
  button.type = 'button';
  button.append(groupIcon('people'), planElement('span', '', text));
  button.addEventListener('click', openGroupView);
  return button;
}

/**
 * Linha do grupo no fim da leitura do dia.
 * @param {object} plan Plano da leitura aberta.
 * @param {boolean} done O dia já foi concluído hoje.
 * @returns {void}
 */
function renderPlanDayEndGroup(plan, done) {
  const data = state.group.data;
  let text = '';
  if (state.group.enabled && isInGroup(data) && data.grupo.plano === plan.id && !needsPlanSync(data)) {
    const now = groupNow(data);
    const view = currentGroupView(data, now);
    const summary = groupTodaySummary(view);
    if (done) {
      text = !data.pendentes.length ? `O grupo ${data.grupo.nome} já sabe que você leu hoje.`
        : state.group.problem ? `A sua leitura vai para o grupo ${data.grupo.nome} assim que a conexão voltar.`
          : `Mandando a sua leitura para o grupo ${data.grupo.nome}...`;
    } else if (view && summary.read > 0 && now.fase === 'lendo') {
      text = `${summary.text} no grupo ${data.grupo.nome}.`;
    }
  }
  elements.planDayEndGroup.hidden = !text;
  elements.planDayEndGroupText.textContent = text;
}

/**
 * Atualiza a tela guardada com um "Amém" (total e se é seu).
 * @param {object} view Tela do grupo.
 * @param {string} memberId Para quem.
 * @param {boolean} mine Se é seu.
 * @param {number} total Total de "Amém" dessa pessoa hoje.
 * @returns {object} Tela nova.
 */
function withAmen(view, memberId, mine, total) {
  const set = new Set(view.meusAmens ?? []);
  if (mine) set.add(memberId);
  else set.delete(memberId);
  return { ...view, amens: { ...(view.amens ?? {}), [memberId]: Math.max(0, total) }, meusAmens: [...set] };
}

/**
 * Diz (ou desfaz) "Amém" para quem já leu hoje. Aparece na hora; o servidor confirma o total.
 * @param {string} memberId Para quem.
 * @returns {Promise<void>}
 */
async function toggleGroupAmen(memberId) {
  const group = state.group;
  const view = group.data.visao;
  if (!isInGroup(group.data) || !view || group.amenBusy.has(memberId)) return;
  const mine = (view.meusAmens ?? []).includes(memberId);
  const before = view.amens?.[memberId] ?? 0;
  group.amenBusy.add(memberId);
  group.data = { ...group.data, visao: withAmen(view, memberId, !mine, before + (mine ? -1 : 1)) };
  renderPlansEverywhere();
  try {
    const response = await groupApi().amem({ ...groupCredentials(group.data), para: memberId, desfazer: mine });
    if (group.data.visao) await saveGroup({ ...group.data, visao: withAmen(group.data.visao, memberId, response.seu, response.total) });
  } catch (error) {
    if (await handleGroupAccessError(error)) return;
    if (group.data.visao) group.data = { ...group.data, visao: withAmen(group.data.visao, memberId, mine, before) };
    showStatus(error.motivo === 'sem-leitura' ? 'Essa pessoa ainda não leu hoje.' : error.message, true);
    if (error.motivo === 'sem-leitura') refreshGroup({ force: true });
  } finally {
    group.amenBusy.delete(memberId);
    renderPlansEverywhere();
  }
}

/**
 * Botões de cima da tela do grupo ("Começar junto" e "Voltar ao plano do grupo").
 * @returns {Promise<void>}
 */
async function handleGroupSync() {
  const group = state.group;
  const data = group.data;
  const plan = isInGroup(data) ? findPlan(state.plans.list, data.grupo.plano) : null;
  if (!plan || group.busy) return;
  if (elements.groupSyncAction.dataset.kind === 'resume') {
    await savePlans(startPlan(state.plans.data, state.plans.list, plan.id, planToday()));
    return;
  }
  const notes = groupPlanNotes(plan, data.grupo.inicio);
  if (notes.length && !window.confirm(`${notes.join(' ')} Começar junto com o grupo?`)) return;
  group.busy = true;
  renderPlansEverywhere();
  try {
    const next = await alignPlanWithGroup(state.group.data);
    await saveGroup(next);
  } finally {
    group.busy = false;
    renderPlansEverywhere();
  }
}

/**
 * Botão do cartão "Hoje" (ler agora ou escolher o próximo plano).
 * @returns {Promise<void>}
 */
async function handleGroupTodayAction() {
  if (elements.groupTodayAction.dataset.kind === 'next') {
    showPlansCatalog();
    showStatus('Abra o plano que o grupo vai ler e toque em “Ler este plano com o grupo”.');
    return;
  }
  await openPlanReading();
}

/**
 * Copia o link do convite.
 * @returns {Promise<void>}
 */
async function copyGroupLink() {
  const link = elements.groupInviteCopy.dataset.link;
  if (!link) return;
  try {
    await navigator.clipboard.writeText(link);
    showStatus('Link do convite copiado. É só colar na conversa.');
  } catch {
    window.prompt('Copie o link do convite:', link);
  }
}

/**
 * Abre a janela de trocar o apelido.
 * @returns {void}
 */
function openGroupRename() {
  if (!isInGroup(state.group.data)) return;
  elements.groupRenameInput.value = state.group.data.membro.apelido;
  showGroupError(elements.groupRenameError, '');
  elements.groupRenameSave.disabled = false;
  elements.groupRenameDialog.showModal();
  elements.groupRenameInput.focus();
}

/**
 * Troca o próprio apelido.
 * @param {SubmitEvent} event Envio.
 * @returns {Promise<void>}
 */
async function submitGroupRename(event) {
  event.preventDefault();
  const data = state.group.data;
  if (!isInGroup(data) || elements.groupRenameSave.disabled) return;
  const nickname = validateNickname(elements.groupRenameInput.value);
  if (!nickname.ok) {
    showGroupError(elements.groupRenameError, nickname.error, elements.groupRenameInput);
    return;
  }
  if (nickname.value === data.membro.apelido) {
    elements.groupRenameDialog.close();
    return;
  }
  elements.groupRenameSave.disabled = true;
  try {
    const response = await groupApi().apelido({ ...groupCredentials(data), apelido: nickname.value });
    rememberNickname(response.apelido);
    const current = state.group.data;
    await saveGroup({
      ...current,
      membro: { ...current.membro, apelido: response.apelido },
      visao: current.visao ? { ...current.visao, membros: current.visao.membros.map((member) => (member.voce ? { ...member, apelido: response.apelido } : member)) } : null,
    });
    elements.groupRenameDialog.close();
    showStatus(`Pronto: no grupo, agora você é ${response.apelido}.`);
  } catch (error) {
    if (await handleGroupAccessError(error)) return;
    showGroupError(elements.groupRenameError, error.message, error.motivo === 'apelido' || error.motivo === 'apelido-em-uso' ? elements.groupRenameInput : null);
  } finally {
    elements.groupRenameSave.disabled = false;
  }
}

/**
 * Abre a janela de tirar alguém do grupo (só para quem criou).
 * @returns {void}
 */
function openGroupManage() {
  if (!isInGroup(state.group.data) || !state.group.data.grupo.dono) return;
  showGroupError(elements.groupManageError, '');
  renderGroupManage();
  elements.groupManageDialog.showModal();
}

/**
 * Lista de quem pode ser tirado do grupo.
 * @returns {void}
 */
function renderGroupManage() {
  const others = (state.group.data.visao?.membros ?? []).filter((member) => !member.voce);
  if (!others.length) {
    elements.groupManageList.replaceChildren(planElement('li', 'group-help', 'Só você está no grupo.'));
    return;
  }
  elements.groupManageList.replaceChildren(...others.map((member) => {
    const item = planElement('li');
    const avatar = planElement('span', `group-avatar tone-${avatarTone(member.id)}`, avatarInitial(member.apelido));
    avatar.setAttribute('aria-hidden', 'true');
    const remove = planElement('button', 'secondary-button', 'Tirar do grupo');
    remove.type = 'button';
    remove.setAttribute('aria-label', `Tirar ${member.apelido} do grupo`);
    remove.addEventListener('click', () => removeGroupMember(member, remove));
    item.append(avatar, planElement('span', 'group-member-name', member.apelido), remove);
    return item;
  }));
}

/**
 * Tira alguém do grupo.
 * @param {{id: string, apelido: string}} member Quem sai.
 * @param {HTMLButtonElement} button Botão (fica desligado enquanto espera).
 * @returns {Promise<void>}
 */
async function removeGroupMember(member, button) {
  if (!window.confirm(`Tirar ${member.apelido} do grupo? As leituras dessa pessoa somem da lista.`)) return;
  button.disabled = true;
  try {
    await groupApi().remover({ ...groupCredentials(state.group.data), alvo: member.id });
    const current = state.group.data;
    if (current.visao) {
      await saveGroup({ ...current, visao: { ...current.visao, membros: current.visao.membros.filter((item) => item.id !== member.id) } });
    }
    renderGroupManage();
    showStatus(`${member.apelido} saiu do grupo.`);
    refreshGroup({ force: true });
  } catch (error) {
    if (await handleGroupAccessError(error)) return;
    button.disabled = false;
    if (error.motivo === 'nao-encontrado') {
      refreshGroup({ force: true }).then(renderGroupManage);
    }
    showGroupError(elements.groupManageError, error.message);
  }
}

/**
 * Abre ou fecha o convite (só para quem criou).
 * @returns {Promise<void>}
 */
async function toggleGroupInvites() {
  const group = state.group;
  if (!isInGroup(group.data) || !group.data.grupo.dono || group.optionBusy) return;
  group.optionBusy = true;
  renderPlansEverywhere();
  try {
    const response = await groupApi().convites({ ...groupCredentials(group.data), aberto: !group.data.grupo.aberto });
    const current = state.group.data;
    await saveGroup({
      ...current,
      grupo: { ...current.grupo, aberto: response.aberto },
      visao: current.visao ? { ...current.visao, grupo: { ...current.visao.grupo, aberto: response.aberto } } : null,
    });
    showStatus(response.aberto ? 'O convite está aberto de novo.' : 'Pronto: ninguém novo entra até você abrir o convite de novo.');
  } catch (error) {
    if (!(await handleGroupAccessError(error))) showStatus(error.message, true);
  } finally {
    group.optionBusy = false;
    renderPlansEverywhere();
  }
}

/**
 * Sai do grupo (o andamento do plano continua neste aparelho).
 * @returns {Promise<void>}
 */
async function leaveGroup() {
  const group = state.group;
  const data = group.data;
  if (!isInGroup(data) || group.optionBusy) return;
  const { nome } = data.grupo;
  const total = data.visao?.membros?.length ?? 0;
  const message = total === 1
    ? `Sair do grupo “${nome}”? Você é a última pessoa nele, então o grupo será apagado.`
    : data.grupo.dono
      ? `Sair do grupo “${nome}”? Quem entrou primeiro depois de você passa a cuidar do grupo. O seu apelido e as suas leituras somem dele.`
      : `Sair do grupo “${nome}”? O seu apelido e as suas leituras somem do grupo. O andamento do plano continua neste aparelho.`;
  if (!window.confirm(message)) return;
  group.optionBusy = true;
  renderPlansEverywhere();
  try {
    await groupApi().sair(groupCredentials(data));
  } catch (error) {
    // "Sem acesso": já não estava no grupo. Qualquer outro erro: continua no grupo e avisa.
    if (error.motivo !== 'sem-acesso') {
      group.optionBusy = false;
      renderPlansEverywhere();
      showStatus(error.message, true);
      return;
    }
  }
  group.optionBusy = false;
  await forgetGroup(`Você saiu do grupo “${nome}”. O andamento do plano continua neste aparelho.`);
  showPlansCatalog();
}

/**
 * Liga os botões e formulários do grupo.
 * @returns {void}
 */
function bindGroupEvents() {
  elements.planDetailGroup.addEventListener('click', () => {
    const plan = findPlan(state.plans.list, state.plans.detailId);
    if (!plan) return;
    const { action } = elements.planDetailGroup.dataset;
    if (action === 'view') openGroupView();
    else openGroupCreate(plan.id, action === 'next' ? 'next' : 'create');
  });
  elements.groupCreateBack.addEventListener('click', () => showPlanDetail(state.group.createPlanId));
  elements.groupStartOptions.addEventListener('change', (event) => {
    if (event.target?.name !== 'group-start') return;
    state.group.startChoice = event.target.value;
    renderGroupCreate();
  });
  elements.groupCreateForm.addEventListener('submit', submitGroupCreate);
  elements.groupJoinForm.addEventListener('submit', submitGroupJoin);
  elements.groupJoinCancel.addEventListener('click', () => {
    state.group.invite = null;
    showPlansCatalog();
  });
  elements.groupBack.addEventListener('click', showPlansCatalog);
  elements.groupSyncAction.addEventListener('click', handleGroupSync);
  elements.groupTodayAction.addEventListener('click', handleGroupTodayAction);
  elements.groupInviteCopy.addEventListener('click', copyGroupLink);
  elements.groupRename.addEventListener('click', openGroupRename);
  elements.groupToggleInvites.addEventListener('click', toggleGroupInvites);
  elements.groupManage.addEventListener('click', openGroupManage);
  elements.groupLeave.addEventListener('click', leaveGroup);
  elements.planDayEndGroupOpen.addEventListener('click', openGroupView);
  elements.groupRenameForm.addEventListener('submit', submitGroupRename);
  elements.groupRenameCancel.addEventListener('click', () => elements.groupRenameDialog.close());
  elements.closeGroupRename.addEventListener('click', () => elements.groupRenameDialog.close());
  elements.closeGroupManage.addEventListener('click', () => elements.groupManageDialog.close());
  closeDialogOnBackdrop(elements.groupRenameDialog);
  closeDialogOnBackdrop(elements.groupManageDialog);
}

/**
 * Convite de grupo no endereço (?grupo=CÓDIGO). Tira o parâmetro do endereço.
 * @returns {string|null} Código.
 */
function takeGroupLink() {
  const code = parseGroupLink(globalThis.location?.search ?? '');
  try {
    globalThis.history?.replaceState(null, '', `${location.pathname}${location.hash}`);
  } catch {
    // Sem histórico: o parâmetro fica, sem problema.
  }
  return code;
}

// ===========================================================================
// Ouvir capítulo: a voz do navegador lê o capítulo, versículo por versículo, com o versículo
// em destaque na tela e um player preso embaixo. Regras (velocidades, voz, fila) em src/listen.mjs.
// ===========================================================================

/** Sem nenhum sinal da voz por este tempo, a leitura é dada como parada (por exemplo, com a tela apagada). */
const LISTEN_STALL_MS = 4000;
/** Pausa curta entre um versículo e outro, para a leitura respirar. */
const LISTEN_VERSE_GAP_MS = 250;
/** Depois que a pessoa rola a tela, a leitura espera este tempo antes de voltar a acompanhar o versículo. */
const LISTEN_FOLLOW_PAUSE_MS = 6000;
/** Fala que "termina" mais rápido que isso não foi falada de verdade (aparelho sem voz, por exemplo). */
const LISTEN_TOO_FAST_MS = 120;

/**
 * Lê do navegador a voz, a velocidade e as opções escolhidas.
 * @returns {ReturnType<typeof normalizeListenSettings>} Configuração.
 */
function readListenSettings() {
  try {
    return normalizeListenSettings(JSON.parse(localStorage.getItem(LISTEN_STORAGE_KEY) || 'null'));
  } catch (error) {
    console.warn('[ouvir] Configuração da voz ignorada.', error);
    return normalizeListenSettings(null);
  }
}

/**
 * Guarda a voz, a velocidade e as opções. Se o navegador não deixar, valem só nesta visita.
 * @returns {void}
 */
function saveListenSettings() {
  try {
    localStorage.setItem(LISTEN_STORAGE_KEY, JSON.stringify(state.listen.settings));
  } catch (error) {
    console.warn('[ouvir] Não foi possível salvar a voz escolhida.', error);
  }
}

/**
 * Aplica numa fala a voz, a velocidade e o tom escolhidos (vale para o capítulo e para as emoções).
 * @param {SpeechSynthesisUtterance} utterance Fala.
 * @returns {void}
 */
function applyListenVoice(utterance) {
  utterance.lang = 'pt-BR';
  utterance.rate = speedRate(state.listen.settings.speed);
  utterance.pitch = LISTEN_PITCH;
  // Escolhe na hora: em alguns navegadores a lista de vozes só fica pronta depois de abrir a página.
  const voice = chooseVoice(speech.getVoices(), state.listen.settings.voice);
  if (voice) {
    utterance.voice = voice;
    // Idioma da própria voz (pt-PT, por exemplo), no formato com hífen.
    utterance.lang = String(voice.lang || 'pt-BR').replace(/_/g, '-');
  }
}

/**
 * Liga o "Ouvir capítulo": botões do leitor e do player, janela de voz e cuidados com a tela.
 * Sem voz no navegador, nada aparece.
 * @returns {void}
 */
function initializeListen() {
  state.listen.settings = readListenSettings();
  if (!speech) {
    return;
  }
  // Botão do leitor: começa a ouvir; se este capítulo já está tocando, pausa ou continua.
  elements.listenChapter.addEventListener('click', () => {
    if (isListeningHere()) {
      toggleListenPause();
    } else {
      startListening();
    }
  });
  elements.listenToggle.addEventListener('click', toggleListenPause);
  elements.listenPrevious.addEventListener('click', () => jumpVerse(-1));
  elements.listenNext.addEventListener('click', () => jumpVerse(1));
  elements.listenClose.addEventListener('click', () => stopListening());
  elements.listenSettings.addEventListener('click', openVoiceDialog);
  // Janela "Voz e velocidade".
  elements.closeVoice.addEventListener('click', () => elements.voiceDialog.close());
  elements.voiceDone.addEventListener('click', () => elements.voiceDialog.close());
  closeDialogOnBackdrop(elements.voiceDialog);
  elements.voiceSpeeds.addEventListener('change', (event) => setListenOption({ speed: event.target.value }, { sample: true }));
  elements.voiceList.addEventListener('change', (event) => setListenOption({ voice: event.target.value }, { sample: true }));
  elements.voiceAutoNext.addEventListener('change', () => setListenOption({ autoNext: elements.voiceAutoNext.checked }));
  elements.voiceKeepAwake.addEventListener('change', () => setListenOption({ keepAwake: elements.voiceKeepAwake.checked }));
  elements.voiceSample.addEventListener('click', playVoiceSample);
  // Em alguns navegadores as vozes chegam depois de abrir a página: atualiza a lista se a janela estiver aberta.
  const refreshVoices = () => {
    if (elements.voiceDialog.open) renderVoiceList();
  };
  if (typeof speech.addEventListener === 'function') {
    speech.addEventListener('voiceschanged', refreshVoices);
  } else {
    speech.onvoiceschanged = refreshVoices;
  }
  // Rolar a tela com o dedo ou o mouse: a leitura para de puxar a tela por alguns segundos.
  for (const name of ['wheel', 'touchmove']) {
    window.addEventListener(name, () => {
      state.listen.userScrolledAt = Date.now();
    }, { passive: true });
  }
  // De volta à página: pede de novo a tela acesa (o navegador solta ao esconder) e confere a voz.
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && state.listen.playing) {
      keepScreenOn(true);
      checkListenAlive();
    }
  });
  // Saindo da página, a voz não fica falando sozinha.
  window.addEventListener('pagehide', () => stopListening());
}

/**
 * Diz se o capítulo aberto no leitor é o que está sendo ouvido.
 * @returns {boolean} true se é o mesmo capítulo.
 */
function isListeningHere() {
  return state.listen.active
    && state.listen.bookId === state.currentBookId
    && state.listen.chapter === state.currentChapter;
}

/**
 * Começa a ouvir o capítulo aberto, do começo.
 * @returns {void}
 */
function startListening() {
  if (!speech || !state.currentVerses.length || state.globalSearch || state.searchMatches) {
    return;
  }
  // Uma leitura por vez: para o "Ouvir" das emoções.
  stopSpeaking();
  const listen = state.listen;
  listen.bookId = state.currentBookId;
  listen.chapter = state.currentChapter;
  listen.bookName = getBookName(state.currentBookId);
  listen.queue = buildListenQueue(state.currentVerses, listen.bookName, listen.chapter);
  listen.index = 0;
  listen.active = true;
  listen.skipped = false;
  listen.quickEnds = 0;
  listen.userScrolledAt = 0;
  // Confere de vez em quando se a voz continua falando (ela pode parar com a tela apagada).
  window.clearInterval(listen.watchdog);
  listen.watchdog = window.setInterval(checkListenAlive, 1500);
  renderAskDock();
  playListening();
}

/**
 * Toca (ou volta a tocar) a partir da fala atual.
 * @returns {void}
 */
function playListening() {
  state.listen.playing = true;
  keepScreenOn(true);
  speakListenItem();
}

/**
 * Fala o item atual da fila e destaca o versículo dele.
 * @returns {void}
 */
function speakListenItem() {
  const listen = state.listen;
  window.clearTimeout(listen.gapTimer);
  const item = listen.queue[listen.index];
  if (!item) {
    finishListenChapter();
    return;
  }
  // Número novo: o fim de qualquer fala anterior (cancelada) será ignorado.
  const token = ++listen.token;
  if (speech.speaking || speech.pending) {
    speech.cancel();
  }
  const utterance = new globalThis.SpeechSynthesisUtterance(item.text);
  applyListenVoice(utterance);
  utterance.addEventListener('start', () => {
    if (token === listen.token) listen.lastEventAt = Date.now();
  });
  utterance.addEventListener('end', () => onListenItemEnd(token, item));
  utterance.addEventListener('error', (event) => onListenItemError(token, event));
  listen.utterance = utterance;
  listen.note = '';
  listen.startedAt = Date.now();
  listen.lastEventAt = listen.startedAt;
  speech.speak(utterance);
  renderListenPlayer();
  renderListenButton();
  followSpokenVerse();
}

/**
 * Fim de uma fala: passa para a próxima (com uma pausa curta ao mudar de versículo) ou fecha o capítulo.
 * @param {number} token Número da fala que terminou.
 * @param {{verse: number, text: string}} item Fala que terminou.
 * @returns {void}
 */
function onListenItemEnd(token, item) {
  const listen = state.listen;
  if (token !== listen.token || !listen.playing) {
    return;
  }
  listen.lastEventAt = Date.now();
  // Fala longa que "termina" na hora, três vezes seguidas: o aparelho não está lendo de verdade.
  if (listen.lastEventAt - listen.startedAt < LISTEN_TOO_FAST_MS && item.text.length > 30) {
    listen.quickEnds += 1;
    if (listen.quickEnds >= 3) {
      pauseListening('A voz não saiu. Em "Voz e velocidade", confira se há voz em português no aparelho.');
      return;
    }
  } else {
    listen.quickEnds = 0;
  }
  listen.index += 1;
  const next = listen.queue[listen.index];
  if (!next) {
    finishListenChapter();
    return;
  }
  if (next.verse === item.verse) {
    speakListenItem();
    return;
  }
  listen.gapTimer = window.setTimeout(() => {
    if (token === listen.token && listen.playing) speakListenItem();
  }, LISTEN_VERSE_GAP_MS);
}

/**
 * Erro da voz. "interrupted" e "canceled" vêm da própria leitura (pausa, pulo, outra fala) e não contam.
 * @param {number} token Número da fala.
 * @param {SpeechSynthesisErrorEvent} event Erro.
 * @returns {void}
 */
function onListenItemError(token, event) {
  if (token !== state.listen.token || event?.error === 'interrupted' || event?.error === 'canceled') {
    return;
  }
  console.info('[ouvir] A voz parou com erro:', event?.error);
  pauseListening(event?.error === 'not-allowed'
    ? 'Toque em ▶ para começar a ouvir.'
    : 'A voz parou. Toque em ▶ para continuar.');
}

/**
 * Pausa a leitura (a posição fica guardada; continuar recomeça a fala atual).
 * @param {string} [note] Aviso para o player.
 * @returns {void}
 */
function pauseListening(note = '') {
  const listen = state.listen;
  if (!listen.active) {
    return;
  }
  listen.playing = false;
  listen.note = note;
  listen.token += 1;
  window.clearTimeout(listen.gapTimer);
  speech.cancel();
  keepScreenOn(false);
  renderListenPlayer();
  renderListenButton();
}

/**
 * Botão de pausar/continuar do player e do leitor.
 * @returns {void}
 */
function toggleListenPause() {
  if (!state.listen.active) {
    return;
  }
  if (state.listen.playing) {
    pauseListening();
  } else {
    stopSpeaking();
    playListening();
  }
}

/**
 * Pula para o versículo anterior ou o próximo.
 * @param {1|-1} direction 1 = próximo; -1 = anterior.
 * @returns {void}
 */
function jumpVerse(direction) {
  const listen = state.listen;
  if (!listen.active) {
    return;
  }
  const target = stepVerse(listen.queue, listen.index, direction);
  if (target < 0) {
    return;
  }
  listen.index = target;
  if (direction > 0) {
    listen.skipped = true;
  }
  // Pulou: a tela volta a acompanhar o versículo na hora.
  listen.userScrolledAt = 0;
  if (listen.playing) {
    speakListenItem();
  } else {
    renderListenPlayer();
    followSpokenVerse();
  }
}

/**
 * Para de ouvir e fecha o player.
 * @returns {void}
 */
function stopListening() {
  const listen = state.listen;
  if (!listen.active) {
    return;
  }
  listen.active = false;
  listen.playing = false;
  listen.note = '';
  listen.token += 1;
  listen.utterance = null;
  window.clearTimeout(listen.gapTimer);
  window.clearInterval(listen.watchdog);
  speech?.cancel();
  keepScreenOn(false);
  clearListenHighlight();
  renderListenPlayer();
  renderListenButton();
  renderAskDock();
}

/**
 * Fim do capítulo ouvido: conta a leitura e decide o que vem depois.
 * - Leitura do plano com outro capítulo no dia: segue para ele.
 * - Leitura do plano que fecha o dia: avisa "Fim da leitura de hoje" e para.
 * - Fora do plano: segue para o próximo capítulo da Bíblia, se a opção estiver ligada.
 * @returns {Promise<void>}
 */
async function finishListenChapter() {
  const listen = state.listen;
  const { bookId, chapter } = listen;
  const reference = `${bookId}.${chapter}`;
  // O plano é conferido antes de registrar a leitura (depois dela, o dia já pode estar concluído).
  const planContext = state.plans.loaded
    ? readingContext(state.plans.data, state.plans.list, reference, planToday())
    : null;
  countListenedChapter(bookId, chapter, { whole: !listen.skipped });
  if (planContext?.nextReading) {
    const [nextBook, nextChapter] = planContext.nextReading.split('.');
    await continueListeningAt(nextBook, Number(nextChapter));
    return;
  }
  if (planContext) {
    speakListenClosing('Fim da leitura de hoje.');
    return;
  }
  if (!listen.settings.autoNext) {
    stopListening();
    return;
  }
  let next = null;
  try {
    next = await followingChapter(bookId, chapter);
  } catch (error) {
    console.info('[ouvir] Próximo capítulo indisponível.', error);
  }
  if (!state.listen.active) {
    return;
  }
  if (!next) {
    // Fim do Apocalipse (ou sem conexão para saber o próximo).
    stopListening();
    return;
  }
  await continueListeningAt(next.bookId, next.chapter);
}

/**
 * Conta o capítulo ouvido até o fim como lido (ofensiva, plano e mapa), uma vez.
 * Ouvido inteiro, sem pular versículos para a frente, conta sempre (até um salmo de 10 segundos).
 * Com pulos, vale a mesma regra de quem lê: o capítulo precisa estar aberto há pelo menos 15 segundos.
 * @param {string} bookId Livro.
 * @param {number} chapter Capítulo.
 * @param {{whole?: boolean}} [options] whole: ouvido do começo ao fim, sem pular para a frente.
 * @returns {void}
 */
function countListenedChapter(bookId, chapter, { whole = false } = {}) {
  const key = `${bookId}.${chapter}`;
  const reading = state.chapterReading;
  // Já contou (o fim do capítulo apareceu na tela) ou o capítulo aberto é outro.
  if (!reading || reading.key !== key) {
    return;
  }
  if (!whole && Date.now() - reading.startedAt < MIN_CHAPTER_READ_MS) {
    return;
  }
  window.clearTimeout(state.chapterReadTimer);
  state.chapterReading = null;
  completeChapterReading(key);
}

/**
 * Capítulo seguinte na ordem da Bíblia (de Gênesis 50 vai para Êxodo 1).
 * @param {string} bookId Livro atual.
 * @param {number} chapter Capítulo atual.
 * @returns {Promise<{bookId: string, chapter: number}|null>} Próximo capítulo, ou null no fim da Bíblia.
 */
async function followingChapter(bookId, chapter) {
  const chapters = await getChapters(bookId);
  const index = chapters.findIndex((item) => Number(item.chapter) === Number(chapter));
  if (index >= 0 && index + 1 < chapters.length) {
    return { bookId, chapter: Number(chapters[index + 1].chapter) };
  }
  const nextBook = state.books[state.books.findIndex((book) => book.id === bookId) + 1];
  if (!nextBook) {
    return null;
  }
  const nextChapters = await getChapters(nextBook.id);
  return nextChapters.length ? { bookId: nextBook.id, chapter: Number(nextChapters[0].chapter) } : null;
}

/**
 * Abre o próximo capítulo e continua lendo dele, do começo.
 * @param {string} bookId Livro.
 * @param {number} chapter Capítulo.
 * @returns {Promise<void>}
 */
async function continueListeningAt(bookId, chapter) {
  const listen = state.listen;
  const token = ++listen.token;
  listen.note = `Abrindo ${getBookName(bookId)} ${chapter}…`;
  renderListenPlayer();
  listen.advancing = true;
  let loaded = false;
  try {
    loaded = await loadChapter(bookId, chapter);
  } finally {
    listen.advancing = false;
  }
  // A pessoa parou ou pausou enquanto o capítulo abria.
  if (!listen.active || !listen.playing || token !== listen.token) {
    return;
  }
  if (!loaded) {
    pauseListening('Não foi possível abrir o próximo capítulo.');
    return;
  }
  listen.bookId = state.currentBookId;
  listen.chapter = state.currentChapter;
  listen.bookName = getBookName(state.currentBookId);
  listen.queue = buildListenQueue(state.currentVerses, listen.bookName, listen.chapter);
  listen.index = 0;
  listen.skipped = false;
  speakListenItem();
}

/**
 * Fala uma frase final (como "Fim da leitura de hoje.") e fecha o player.
 * @param {string} text Frase.
 * @returns {void}
 */
function speakListenClosing(text) {
  const listen = state.listen;
  const token = ++listen.token;
  listen.index = listen.queue.length;
  listen.note = text;
  renderListenPlayer();
  const utterance = new globalThis.SpeechSynthesisUtterance(text);
  applyListenVoice(utterance);
  const done = () => {
    if (token === listen.token) stopListening();
  };
  utterance.addEventListener('end', done);
  utterance.addEventListener('error', done);
  listen.utterance = utterance;
  listen.lastEventAt = Date.now();
  speech.speak(utterance);
}

/**
 * Confere se a voz continua falando. Sem sinal por alguns segundos (tela apagada, navegador em segundo
 * plano), a leitura vira "pausada" para a pessoa continuar com um toque.
 * @returns {void}
 */
function checkListenAlive() {
  const listen = state.listen;
  if (!listen.active || !listen.playing || listen.advancing || speech.speaking || speech.pending) {
    return;
  }
  if (Date.now() - listen.lastEventAt < LISTEN_STALL_MS) {
    return;
  }
  if (listen.index >= listen.queue.length) {
    stopListening();
    return;
  }
  pauseListening('A leitura parou. Toque em ▶ para continuar.');
}

/**
 * Mantém a tela acesa enquanto ouve (sem ela, muitos celulares param a voz ao apagar a tela).
 * @param {boolean} on true para pedir; false para soltar.
 * @returns {Promise<void>}
 */
async function keepScreenOn(on) {
  const listen = state.listen;
  const wakeLock = globalThis.navigator?.wakeLock;
  if (!on || !listen.settings.keepAwake) {
    const lock = listen.wakeLock;
    listen.wakeLock = null;
    lock?.release?.().catch(() => {});
    return;
  }
  if (!wakeLock || listen.wakeLock || document.hidden) {
    return;
  }
  try {
    const lock = await wakeLock.request('screen');
    // Pausou ou parou enquanto o pedido estava em andamento: solta na hora.
    if (!(listen.playing || state.devotional.voice?.playing) || !listen.settings.keepAwake) {
      lock.release().catch(() => {});
      return;
    }
    listen.wakeLock = lock;
    lock.addEventListener?.('release', () => {
      if (listen.wakeLock === lock) listen.wakeLock = null;
    });
  } catch (error) {
    // Bateria fraca ou navegador que não deixa: a leitura continua, só sem a tela presa.
    console.info('[ouvir] Não foi possível manter a tela acesa.', error);
  }
}

/**
 * Mostra o botão "Ouvir" do leitor e o estado dele (Ouvir, Ouvindo, Pausado).
 * Buscar dentro do capítulo ou em toda a Bíblia encerra a leitura em voz alta.
 * @returns {void}
 */
function renderListenButton() {
  const searching = Boolean(state.globalSearch || state.searchMatches);
  if (searching && state.listen.active) {
    stopListening();
  }
  const available = Boolean(speech) && !searching && state.currentVerses.length > 0;
  elements.listenChapter.hidden = !available;
  if (!available) {
    return;
  }
  const here = isListeningHere();
  const playing = here && state.listen.playing;
  elements.listenChapter.classList.toggle('is-active', here);
  elements.listenChapterLabel.textContent = playing ? 'Ouvindo' : here ? 'Pausado' : 'Ouvir';
  elements.listenChapter.setAttribute('aria-label', playing
    ? 'Pausar a leitura em voz alta'
    : here
      ? 'Continuar a leitura em voz alta'
      : `Ouvir ${getBookName(state.currentBookId)} ${state.currentChapter} em voz alta`);
}

/**
 * Desenha o player: capítulo, versículo, barra de progresso e botões.
 * @returns {void}
 */
function renderListenPlayer() {
  const listen = state.listen;
  elements.listenPlayer.hidden = !listen.active;
  // Abre espaço no fim da página e sobe o aviso da ofensiva, para o player não cobrir nada.
  document.body.classList.toggle('is-listening', listen.active);
  if (!listen.active) {
    return;
  }
  const progress = listenProgress(listen.queue, listen.index);
  const where = progress.verse ? `Versículo ${progress.verse} de ${progress.last}` : 'Início do capítulo';
  // Pausado: frase curta, que cabe no player do celular.
  const paused = progress.verse ? `Pausado no versículo ${progress.verse}` : 'Pausado no início';
  elements.listenTitle.textContent = `${listen.bookName} ${listen.chapter}`;
  elements.listenStatus.textContent = listen.note || (listen.playing ? where : paused);
  elements.listenProgress.firstElementChild.style.width = `${Math.round(progress.fraction * 100)}%`;
  elements.listenPlayer.classList.toggle('is-paused', !listen.playing);
  elements.listenToggle.setAttribute('aria-label', listen.playing ? 'Pausar' : 'Continuar');
  elements.listenPrevious.disabled = listen.index <= 0 || listen.index >= listen.queue.length;
  elements.listenNext.disabled = listen.index >= listen.queue.length || stepVerse(listen.queue, listen.index, 1) < 0;
}

/**
 * Destaca na tela o versículo que a voz está lendo (no modo texto e no modo conversa).
 * @returns {HTMLElement|null} Primeiro elemento destacado.
 */
function applyListenHighlight() {
  clearListenHighlight();
  const listen = state.listen;
  if (!isListeningHere() || state.globalSearch || state.searchMatches) {
    return null;
  }
  const verse = listen.queue[Math.min(listen.index, listen.queue.length - 1)]?.verse;
  if (!verse) {
    return null;
  }
  // No modo conversa, um versículo pode estar dividido em vários pedaços (narração e balões).
  const targets = elements.verseList.classList.contains('is-chat')
    ? [...elements.verseList.querySelectorAll(`.chat-piece[data-verse="${verse}"]`)]
    : [document.querySelector(`#verse-${listen.bookId}-${listen.chapter}-${verse}`)].filter(Boolean);
  for (const node of targets) {
    node.classList.add('is-speaking');
  }
  return targets[0] ?? null;
}

/**
 * Tira o destaque do versículo lido.
 * @returns {void}
 */
function clearListenHighlight() {
  for (const node of elements.verseList.querySelectorAll('.is-speaking')) {
    node.classList.remove('is-speaking');
  }
}

/**
 * Depois de redesenhar o capítulo (favoritar, trocar o modo), o destaque volta ao versículo lido.
 * @returns {void}
 */
function scheduleListenHighlight() {
  if (state.listen.active) {
    requestAnimationFrame(() => applyListenHighlight());
  }
}

/**
 * Destaca o versículo lido e rola a tela até ele quando estiver fora de vista,
 * a não ser que a pessoa tenha acabado de rolar a tela por conta própria.
 * @returns {void}
 */
function followSpokenVerse() {
  const target = applyListenHighlight();
  if (!target || state.activeView !== 'reader' || Date.now() - state.listen.userScrolledAt < LISTEN_FOLLOW_PAUSE_MS) {
    return;
  }
  const box = target.getBoundingClientRect();
  // Área livre entre o título preso no alto e o player preso embaixo.
  const top = elements.chapterHeading?.getBoundingClientRect().bottom ?? 0;
  const bottom = elements.listenPlayer.hidden ? window.innerHeight : elements.listenPlayer.getBoundingClientRect().top;
  if (box.top >= top + 8 && box.bottom <= bottom - 8) {
    return;
  }
  // 'auto': o CSS deixa a rolagem suave só para quem não pediu movimento reduzido.
  target.scrollIntoView({ behavior: 'auto', block: 'center' });
}

/**
 * Fecha uma janela ao tocar fora dela (no fundo escurecido), como os bottom sheets do app.
 * @param {HTMLDialogElement} dialog Janela.
 * @returns {void}
 */
function closeDialogOnBackdrop(dialog) {
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) {
      return;
    }
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) {
      dialog.close();
    }
  });
}

/**
 * Abre a janela "Voz e velocidade".
 * @returns {void}
 */
function openVoiceDialog() {
  renderVoiceDialog();
  if (!elements.voiceDialog.open) {
    elements.voiceDialog.showModal();
  }
}

/**
 * Cria uma opção de escolha (velocidade ou voz) com título e, se houver, uma explicação curta.
 * @param {string} name Grupo (name do input).
 * @param {string} value Valor.
 * @param {string} title Texto principal.
 * @param {string} detail Explicação ('' = sem).
 * @param {boolean} checked Opção marcada.
 * @returns {HTMLLabelElement} Opção.
 */
function createVoiceOption(name, value, title, detail, checked) {
  const label = document.createElement('label');
  label.className = 'voice-option';
  const input = document.createElement('input');
  input.type = 'radio';
  input.name = name;
  input.value = value;
  input.checked = checked;
  const text = document.createElement('span');
  text.className = 'voice-option-text';
  const strong = document.createElement('span');
  strong.className = 'voice-option-name';
  strong.textContent = title;
  text.append(strong);
  if (detail) {
    const small = document.createElement('span');
    small.className = 'voice-option-detail';
    small.textContent = detail;
    text.append(small);
  }
  label.append(input, text);
  return label;
}

/**
 * Preenche a janela de voz: velocidades, vozes, dica e opções.
 * @returns {void}
 */
function renderVoiceDialog() {
  const { settings } = state.listen;
  elements.voiceSpeeds.replaceChildren(...LISTEN_SPEEDS.map((speed) => createVoiceOption(
    'listen-speed', speed.id, speed.label, speed.id === DEFAULT_LISTEN_SPEED ? 'padrão' : '', speed.id === settings.speed,
  )));
  renderVoiceList();
  elements.voiceAutoNext.checked = settings.autoNext;
  elements.voiceKeepAwake.checked = settings.keepAwake;
  // Navegador sem "manter a tela acesa": a opção some.
  elements.voiceKeepAwake.parentElement.hidden = !globalThis.navigator?.wakeLock;
}

/**
 * Lista as vozes em português do aparelho e, quando só há uma, explica como ter outras.
 * @returns {void}
 */
function renderVoiceList() {
  const all = speech.getVoices();
  const voices = portugueseVoices(all);
  const current = chooseVoice(all, state.listen.settings.voice);
  elements.voiceList.replaceChildren(...voices.map((voice) => {
    const { name, detail } = describeVoice(voice);
    return createVoiceOption('listen-voice', voiceId(voice), name, detail, voice === current);
  }));
  const android = isAndroidDevice(globalThis.navigator?.userAgent);
  const ios = isIosDevice(globalThis.navigator ?? {});
  // No Android a voz de verdade é escolhida nas configurações do celular: a dica aparece sempre.
  elements.voiceHelp.hidden = !android && voices.length > 1;
  elements.voiceHelpSteps.hidden = !android;
  if (voices.length === 0) {
    elements.voiceHelpText.textContent = android
      ? 'Não encontramos voz em português neste celular. Para instalar uma:'
      : 'Não encontramos voz em português neste aparelho; o navegador vai usar a voz padrão dele.';
  } else if (android) {
    elements.voiceHelpText.textContent = 'No Android, o navegador mostra uma voz por idioma. A voz que fala é a escolhida nas configurações do celular:';
  } else if (ios) {
    elements.voiceHelpText.textContent = 'Este aparelho oferece só esta voz em português para sites.';
  } else {
    elements.voiceHelpText.textContent = 'Este navegador oferece só esta voz em português. No computador, o Microsoft Edge tem vozes naturais em português, bem mais agradáveis.';
  }
}

/**
 * Muda uma opção da voz, guarda e aplica.
 * @param {Partial<ReturnType<typeof normalizeListenSettings>>} change O que mudou.
 * @param {{sample?: boolean}} [options] sample: tocar o exemplo com a mudança.
 * @returns {void}
 */
function setListenOption(change, { sample = false } = {}) {
  state.listen.settings = normalizeListenSettings({ ...state.listen.settings, ...change });
  saveListenSettings();
  if ('keepAwake' in change) {
    keepScreenOn(state.listen.playing);
  }
  if (sample) {
    playVoiceSample();
  }
}

/**
 * Toca o exemplo da voz. Enquanto ouve um capítulo, o exemplo é a própria leitura:
 * a fala atual recomeça com a voz e a velocidade novas.
 * @returns {void}
 */
function playVoiceSample() {
  if (state.listen.playing) {
    speakListenItem();
    return;
  }
  stopSpeaking();
  speech.cancel();
  const utterance = new globalThis.SpeechSynthesisUtterance(VOICE_SAMPLE_TEXT);
  applyListenVoice(utterance);
  state.listen.sample = utterance;
  speech.speak(utterance);
}

// ===========================================================================
// Mapa da leitura: quanto da Bíblia já foi lido, livro por livro, e os marcos do caminho.
// As contas ficam em src/reading-map.mjs; aqui fica a tela.
// ===========================================================================

/**
 * Liga os toques do mapa: livros, capítulos da janela e o botão de continuar.
 * @returns {void}
 */
function bindMapEvents() {
  elements.mapBooks.addEventListener('click', (event) => {
    const button = event.target.closest?.('[data-book]');
    if (button) openMapBook(button.dataset.book);
  });
  elements.mapBookChapters.addEventListener('click', (event) => {
    const button = event.target.closest?.('[data-chapter]');
    if (button && state.map.bookId) openMapChapter(state.map.bookId, Number(button.dataset.chapter));
  });
  elements.mapBookContinue.addEventListener('click', () => {
    if (state.map.bookId) openMapChapter(state.map.bookId, Number(elements.mapBookContinue.dataset.chapter));
  });
  elements.closeMapBook.addEventListener('click', () => elements.mapBookDialog.close());
  closeDialogOnBackdrop(elements.mapBookDialog);
}

/**
 * Livros na ordem do leitor, com os capítulos de cada um (do arquivo BPM do aparelho).
 * @returns {Promise<Array<{id: string, name: string, chapters: number[]}>>} Livros.
 */
async function readingMapBooks() {
  const corpus = await getLocalCorpus();
  const byId = new Map(corpus.map((book) => [book.id, book]));
  const order = state.books.length > 0 ? state.books.map((book) => book.id) : [...byId.keys()];
  return order.filter((id) => byId.has(id)).map((id) => ({
    id,
    name: state.books.find((book) => book.id === id)?.name || byId.get(id).name || id,
    chapters: byId.get(id).chapters.map((item) => item.chapter),
  }));
}

/**
 * Desenha o mapa da leitura com o registro de capítulos lidos de agora.
 * @returns {Promise<void>}
 */
async function renderReadingMap() {
  const version = ++state.map.version;
  if (!state.map.summary) {
    elements.mapLoading.hidden = false;
    elements.mapLoading.textContent = 'Preparando o mapa…';
  }
  let books;
  try {
    books = await readingMapBooks();
  } catch (error) {
    if (version !== state.map.version) return;
    console.info('[mapa] Lista de capítulos indisponível.', error);
    elements.mapLoading.hidden = false;
    elements.mapLoading.textContent = 'Não foi possível preparar o mapa agora. Confira a conexão e tente de novo.';
    return;
  }
  // Outro desenho começou enquanto este esperava.
  if (version !== state.map.version) {
    return;
  }
  const summary = summarizeReadingMap(getReadingLog(), books, dateKey(new Date()));
  state.map.summary = summary;
  elements.mapLoading.hidden = true;
  renderMapSummary(summary);
  renderMapMilestones(summary);
  renderMapBooks(summary);
  if (elements.mapBookDialog.open && state.map.bookId) {
    renderMapBook(state.map.bookId);
  }
}

/**
 * Elemento com classe e texto.
 * @param {string} tag Tag.
 * @param {string} className Classe.
 * @param {string} [text] Texto.
 * @returns {HTMLElement} Elemento.
 */
function mapElement(tag, className, text = '') {
  const node = document.createElement(tag);
  node.className = className;
  if (text) node.textContent = text;
  return node;
}

/**
 * Total lido, barra da Bíblia inteira e números de cada Testamento.
 * @param {ReturnType<typeof summarizeReadingMap>} summary Resumo.
 * @returns {void}
 */
function renderMapSummary(summary) {
  elements.mapSummary.hidden = false;
  elements.mapTotal.replaceChildren(mapElement('strong', 'map-total-count', formatCount(summary.read)), ` de ${chaptersLabel(summary.total)}`);
  fillPlanBar(elements.mapTotalBar, summary.read, summary.total);
  const parts = [`${formatPercent(summary.read, summary.total)} da Bíblia`];
  if (summary.newThisWeek > 0) {
    parts.push(`${summary.newThisWeek === 1 ? '1 capítulo novo' : `${formatCount(summary.newThisWeek)} capítulos novos`} nesta semana`);
  }
  if (summary.completeBooks > 0) {
    parts.push(summary.completeBooks === 1 ? '1 livro completo' : `${summary.completeBooks} livros completos`);
  }
  elements.mapTotalNote.textContent = summary.read === 0
    ? 'Comece por qualquer capítulo: ele aparece aqui assim que você chegar ao fim dele.'
    : parts.join(' · ');
  elements.mapTestaments.replaceChildren(...summary.testaments.map((group) => {
    const item = mapElement('div', 'map-testament-stat');
    const bar = mapElement('span', 'plan-progress-bar is-thin');
    const fill = document.createElement('span');
    fill.style.width = `${group.total ? Math.round((group.read / group.total) * 100) : 0}%`;
    bar.append(fill);
    item.append(
      mapElement('dt', 'map-testament-name', group.title),
      mapElement('dd', 'map-testament-count', `${formatCount(group.read)} de ${formatCount(group.total)}`),
      bar,
    );
    return item;
  }));
}

/**
 * Marcos do caminho: o próximo em destaque, com a dica do que falta, e os já alcançados com a data.
 * @param {ReturnType<typeof summarizeReadingMap>} summary Resumo.
 * @returns {void}
 */
function renderMapMilestones(summary) {
  const milestones = readingMilestones(summary);
  const next = milestones.find((item) => !item.done) ?? null;
  elements.mapMilestones.hidden = false;
  elements.mapNext.textContent = next
    ? `Próximo marco: ${next.title}. ${next.hint}`
    : 'Você alcançou todos os marcos. Que caminhada!';
  elements.mapMilestoneList.replaceChildren(...milestones.map((item) => {
    const row = mapElement('li', `map-milestone${item.done ? ' is-done' : ''}${item === next ? ' is-next' : ''}`);
    const seal = mapElement('span', 'map-seal');
    seal.setAttribute('aria-hidden', 'true');
    const copy = mapElement('span', 'map-milestone-copy');
    copy.append(mapElement('span', 'map-milestone-title', item.title));
    copy.append(mapElement('span', 'map-milestone-text', item.done
      ? `Alcançado em ${formatPlanDate(item.date)}`
      : item === next ? 'Próximo' : 'Mais adiante'));
    row.append(seal, copy);
    return row;
  }));
}

/**
 * Livros por Testamento: nome, capítulos lidos e uma barrinha. Tocar abre os capítulos do livro.
 * @param {ReturnType<typeof summarizeReadingMap>} summary Resumo.
 * @returns {void}
 */
function renderMapBooks(summary) {
  elements.mapBooks.replaceChildren(...summary.testaments.map((group) => {
    const section = mapElement('section', 'map-testament');
    const titleId = `map-testament-${group.id}`;
    section.setAttribute('aria-labelledby', titleId);
    const heading = mapElement('div', 'map-testament-heading');
    const title = mapElement('h2', 'map-section-title', group.title);
    title.id = titleId;
    heading.append(title, mapElement('span', 'map-testament-books', `${group.completeBooks} de ${group.books} livros completos`));
    const list = mapElement('ul', 'map-book-grid');
    for (const book of summary.books.filter((item) => item.testament === group.id)) {
      const button = mapElement('button', `map-book${book.complete ? ' is-complete' : book.read ? ' is-started' : ''}`);
      button.type = 'button';
      button.dataset.book = book.id;
      button.setAttribute('aria-label', `${book.name}: ${book.read} de ${chaptersLabel(book.total)} lidos${book.complete ? ', livro completo' : ''}`);
      const bar = mapElement('span', 'map-book-bar');
      const fill = document.createElement('span');
      fill.style.width = `${book.total ? Math.round((book.read / book.total) * 100) : 0}%`;
      bar.append(fill);
      button.append(
        mapElement('span', 'map-book-name', book.name),
        mapElement('span', 'map-book-count', book.complete ? '✓' : `${book.read}/${book.total}`),
        bar,
      );
      const item = document.createElement('li');
      item.append(button);
      list.append(item);
    }
    section.append(heading, list);
    return section;
  }));
}

/**
 * Abre a janela com os capítulos de um livro.
 * @param {string} bookId Livro.
 * @returns {void}
 */
function openMapBook(bookId) {
  state.map.bookId = bookId;
  renderMapBook(bookId);
  if (!elements.mapBookDialog.open) {
    elements.mapBookDialog.showModal();
  }
}

/**
 * Preenche a janela do livro: situação, barra, quadradinhos dos capítulos e o botão de continuar.
 * @param {string} bookId Livro.
 * @returns {void}
 */
function renderMapBook(bookId) {
  const book = state.map.summary?.books.find((item) => item.id === bookId);
  if (!book) {
    return;
  }
  elements.mapBookEyebrow.textContent = book.testament === 'nt' ? 'NOVO TESTAMENTO' : 'ANTIGO TESTAMENTO';
  elements.mapBookTitle.textContent = book.name;
  elements.mapBookStatus.textContent = book.complete
    ? `Livro completo · terminado em ${formatPlanDate(book.completedOn)}`
    : book.read
      ? `${book.read} de ${chaptersLabel(book.total)} lidos`
      : `${chaptersLabel(book.total)} · nenhum lido ainda`;
  fillPlanBar(elements.mapBookBar, book.read, book.total);
  elements.mapBookChapters.replaceChildren(...book.chapters.map((item) => {
    const button = mapElement('button', `map-chapter${item.read ? ' is-read' : ''}`, String(item.chapter));
    button.type = 'button';
    button.dataset.chapter = String(item.chapter);
    button.setAttribute('aria-label', item.read
      ? `Capítulo ${item.chapter}, lido em ${formatPlanDate(item.first)}`
      : `Capítulo ${item.chapter}, ainda não lido`);
    const cell = document.createElement('li');
    cell.append(button);
    return cell;
  }));
  const next = book.nextChapter ?? book.chapters[0]?.chapter ?? 1;
  elements.mapBookContinue.dataset.chapter = String(next);
  elements.mapBookContinue.textContent = book.complete
    ? `Ler de novo: ${book.name} ${next} →`
    : `${book.read ? 'Continuar em' : 'Começar em'} ${book.name} ${next} →`;
}

/**
 * Abre um capítulo do mapa no leitor.
 * @param {string} bookId Livro.
 * @param {number} chapter Capítulo.
 * @returns {Promise<void>}
 */
async function openMapChapter(bookId, chapter) {
  if (!state.books.some((book) => book.id === bookId)) {
    showStatus('Não foi possível abrir este capítulo agora. Confira a conexão e tente de novo.', true);
    return;
  }
  elements.mapBookDialog.close();
  activateView('reader');
  if (await loadChapter(bookId, chapter)) {
    elements.readerToolbar.scrollIntoView({ behavior: 'auto', block: 'start' });
  }
}

initializeStickyReader();
initializeTheme();
initializeTextSize();
initializeVersions();
initializeGlossary();
initializeIntros();
initializeSimpleMode();
initializeReadingMode();
initializeAsk();
initializeStreak();
initializeConnection();
initializeInstall();
initializeNotify();
initializePlans();
initializeGroup();
initializeTransfer();
initializeCloud();
initializeListen();
bindEvents();
bindPlanEvents();
bindGroupEvents();
bindMapEvents();
bindHighlightEvents();
bindTodayEvents();
bindDevotionalEvents();
// Aberto por um link de versículo ou pela leitura do plano na notificação: vai direto para o leitor.
if (/[?&](versiculo|leitura)=/.test(globalThis.location?.search ?? '')) activateView('reader');
openDevotionalFromLink();
initializeDailyVerse();
// Estudos guardados: leitura rápida do aparelho, sem segurar a abertura do app.
refreshStudies();
// O aviso de "importado"/"chegou do outro aparelho" vem depois do capítulo carregar, para nenhum
// aviso da carga (como "usando o texto no aparelho") passar por cima dele. A cópia na nuvem também
// só começa depois da primeira carga (com a Bíblia, os planos e o grupo já lidos).
initializeApp().finally(() => {
  showReloadNotice();
  startCloudSync();
});
registerServiceWorker();
