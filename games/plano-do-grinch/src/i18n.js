// Bilingual dictionary & complete Dr. Seuss-style rhyming narration (EN + PT-BR).
// Every phrase lives side-by-side so `missingKeys(dict)` catches any gap in Node tests.

import { createI18n } from 'slopkit/i18n';

export const dict = {
  'page.title': {
    en: "The Grinch's Grand Plan",
    pt: 'O Grande Plano do Grinch',
  },
  'game.kicker': {
    en: '3D RHYMING PUZZLE STORYBOOK',
    pt: 'HISTÓRIA 3D EM RIMAS E PUZZLES',
  },
  'game.title': {
    en: "The Grinch's Grand Plan",
    pt: 'O Grande Plano do Grinch',
  },
  'game.slogan': {
    en: 'Six sneaky rooms, whimsical rhymes, and a heart that grows!',
    pt: 'Seis salas, rimas travessas e um coração gigante!',
  },
  'menu.teaser': {
    en: 'High on the peak, a holiday scheme — rhymes and puzzles for every age dream!',
    pt: 'No alto do monte, um plano natalino — rimas e enigmas pra grande e pequenino!',
  },
  'mode.kids.age': {
    en: '3–4 YRS',
    pt: '3–4 ANOS',
  },
  'mode.kids.name': {
    en: 'Little Ones',
    pt: 'Pequenos',
  },
  'mode.kids.desc': {
    en: 'Shapes, colors, counting & voice rhymes',
    pt: 'Formas, cores, contagem e rimas faladas',
  },
  'mode.tweens.age': {
    en: '10 YRS',
    pt: '10 ANOS',
  },
  'mode.tweens.name': {
    en: 'Adventurers',
    pt: 'Aventureiros',
  },
  'mode.tweens.desc': {
    en: 'Spatial puzzles, sliding & circuits',
    pt: 'Lógica espacial, deslize e circuitos',
  },
  'mode.adults.age': {
    en: 'ADULTS',
    pt: 'ADULTOS',
  },
  'mode.adults.name': {
    en: 'Masters',
    pt: 'Mestres',
  },
  'mode.adults.desc': {
    en: 'Deep logic, balance & exact par moves',
    pt: 'Lógica avançada, equilíbrio e par exato',
  },

  // Controls & HUD
  'hud.chapter': {
    en: 'Room {n}/6',
    pt: 'Sala {n}/6',
  },
  'hud.moves': {
    en: 'Moves {m} · Par {p}',
    pt: 'Jogadas {m} · Par {p}',
  },
  'hud.movesSimple': {
    en: 'Moves {m}',
    pt: 'Jogadas {m}',
  },
  'hud.starsCount': {
    en: '{n}/18 ★',
    pt: '{n}/18 ★',
  },
  'hud.undo': {
    en: 'Undo',
    pt: 'Desfazer',
  },
  'hud.reset': {
    en: 'Reset',
    pt: 'Reiniciar',
  },
  'hud.hint': {
    en: "Max's Hint",
    pt: 'Dica do Max',
  },
  'hud.rotate': {
    en: 'Rotate 90°',
    pt: 'Girar 90°',
  },
  'hud.switchHero': {
    en: 'Active: {who}',
    pt: 'Mover: {who}',
  },
  'hud.grinch': {
    en: 'Grinch',
    pt: 'Grinch',
  },
  'hud.max': {
    en: 'Max',
    pt: 'Max',
  },
  'hud.listen': {
    en: 'Hear rhyme again',
    pt: 'Ouvir rima de novo',
  },
  'hud.mute': {
    en: 'Toggle sound',
    pt: 'Ligar ou silenciar som',
  },
  'hud.chapters': {
    en: 'Rooms',
    pt: 'Salas',
  },
  'hud.menu': {
    en: 'Home',
    pt: 'Início',
  },
  'hud.next': {
    en: 'Continue',
    pt: 'Continuar',
  },
  'hud.playRoom': {
    en: 'Sneak inside!',
    pt: 'Entrar na sala!',
  },
  'hud.skip': {
    en: 'Skip',
    pt: 'Pular',
  },
  'hud.nextRoom': {
    en: 'Next room!',
    pt: 'Próxima sala!',
  },
  'hud.seeEnding': {
    en: 'To Mount Crumpit!',
    pt: 'Subir o monte!',
  },
  'hud.playAgain': {
    en: 'Play again',
    pt: 'Jogar de novo',
  },
  'hud.chooseMode': {
    en: 'Choose age mode',
    pt: 'Escolher idade',
  },
  'hud.replayRoom': {
    en: 'Replay',
    pt: 'Repetir',
  },
  'hud.weightBalance': {
    en: 'Left {l} ⚖️ Right {r}',
    pt: 'Esq. {l} ⚖️ Dir. {r}',
  },
  'hud.fragileRule': {
    en: '💎 Keep the crystal gift on the outer edge!',
    pt: '💎 Deixe o presente frágil na borda externa!',
  },
  'hud.bellRule': {
    en: '🔔 Keep the 3 jingle gifts apart (never touching)!',
    pt: '🔔 Deixe os 3 presentes com guizo separados!',
  },
  'hud.balanceRule': {
    en: '⚖️ Pack all 6 pieces with equal Left & Right weight!',
    pt: '⚖️ Encaixe as 6 peças com o mesmo peso nos dois lados!',
  },
  'hud.creakyRule': {
    en: '🪵 Creaky planks pop up into walls after 1 crossing!',
    pt: '🪵 Tábuas que rangem viram parede após 1 passagem!',
  },
  'hud.coopRule': {
    en: '🐾 Tap Grinch or Max to switch — bounce off Max!',
    pt: '🐾 Toque no Grinch ou no Max para alternar — use o Max de batente!',
  },
  'hud.coopAdultRule': {
    en: '🐾 Collect all 3 feast dishes to unlock the Star! Rugs stop slides.',
    pt: '🐾 Pegue os 3 pratos para abrir a Estrela! Tapetes freiam o deslize.',
  },
  'hud.lightsRule': {
    en: '✨ Tap bulbs to turn every single light OFF!',
    pt: '✨ Toque nas lâmpadas para apagar TODAS as luzes!',
  },
  'hud.stockingRule': {
    en: '🧦 Tap two hooks to swap stockings until every clue turns ✅!',
    pt: '🧦 Toque em dois ganchos para trocar as meias até todas as pistas ficarem ✅!',
  },
  'hud.packTapRule': {
    en: '🎁 Tap a piece, rotate if needed, then tap the grid to place it!',
    pt: '🎁 Toque numa peça, gire se precisar e toque no tabuleiro para encaixar!',
  },
  'hud.swipeHint': {
    en: 'Swipe or use the arrows to slide!',
    pt: 'Deslize o dedo ou use as setas!',
  },
  'hud.heartGrew': {
    en: "The Grinch's heart grew THREE sizes today!",
    pt: 'O coração do Grinch cresceu TRÊS tamanhos!',
  },
  'hud.withHint': {
    en: 'Solved with Max’s help',
    pt: 'Com a ajudinha do Max',
  },
  'hud.perfectPar': {
    en: 'Master Par!',
    pt: 'Par Perfeito!',
  },

  // Boot errors
  'boot.noWebGL': {
    en: '3D graphics (WebGL) are needed for this storybook.',
    pt: 'Este jogo precisa de gráficos 3D (WebGL) no navegador.',
  },
  'boot.noWebGLHint': {
    en: 'Enable hardware acceleration or try a modern mobile browser.',
    pt: 'Ative a aceleração gráfica ou abra num navegador atualizado.',
  },

  // Counting & size feedback for 3-4yo
  'count.1': { en: 'One! Yum!', pt: 'Um! Que delícia!' },
  'count.2': { en: 'Two! Sweet!', pt: 'Dois! Que cheiro bom!' },
  'count.3': { en: 'Three! All cookies!', pt: 'Três! Todos os biscoitos!' },
  'yuck.slipper': {
    en: 'Eww, a fuzzy slipper! Find the Santa cookies!',
    pt: 'Eca, um chinelo peludo! Ache os biscoitos de Papai Noel!',
  },
  'yuck.sock': {
    en: 'Phew, a silly smelly sock! Tap the sweet cookies!',
    pt: 'Ufa, uma meia chulé! Toque nos biscoitos docinhos!',
  },
  'size.1': { en: 'Tiny cupcake first!', pt: 'Primeiro o bolinho pequenino!' },
  'size.2': { en: 'Medium pudding next!', pt: 'Agora o pudim médio!' },
  'size.3': { en: 'Giant Who-roast! Now tap the big Golden Star!', pt: 'O grande assado! Agora toque na Estrela Dourada!' },
  'size.wrong': {
    en: 'Let us pick the smallest shining dish first!',
    pt: 'Vamos pegar primeiro o pratinho menor que está brilhando!',
  },
  'kids.colorPrompt': {
    en: 'Tap the {color} lights!',
    pt: 'Toque nas luzinhas {color}!',
  },
  'color.red': { en: 'RED ⭐', pt: 'VERMELHAS ⭐' },
  'color.gold': { en: 'YELLOW ☀️', pt: 'AMARELAS ☀️' },
  'color.blue': { en: 'BLUE ❄️', pt: 'AZUIS ❄️' },
  'kids.pairsPrompt': {
    en: 'Tap two matching stockings!',
    pt: 'Toque em duas meias iguaizinhas!',
  },
  'kids.ababPrompt': {
    en: 'Which stocking comes next in the row?',
    pt: 'Qual meia completa a fileira?',
  },
  'kids.starPrompt': {
    en: 'Tap the big shining Golden Star!',
    pt: 'Toque na grande Estrela Dourada!',
  },

  // Stocking clue labels (short iconic text for 10+ and Adults)
  'clue.at': { en: '{a} is on hook #{pos}', pt: '{a} fica no gancho #{pos}' },
  'clue.notAt': { en: '{a} is NOT on hook #{pos}', pt: '{a} NÃO fica no gancho #{pos}' },
  'clue.leftOf': { en: '{a} is left of {b}', pt: '{a} fica à esquerda de {b}' },
  'clue.nextTo': { en: '{a} is next to {b}', pt: '{a} fica ao lado de {b}' },
  'clue.notNextTo': { en: '{a} is NOT next to {b}', pt: '{a} NÃO encosta em {b}' },
  'clue.dist': { en: '{d} hook between {a} & {b}', pt: '{d} gancho entre {a} e {b}' },
  'clue.edge': { en: '{a} is on an end hook', pt: '{a} fica numa ponta' },

  // Chapter names
  'ch.1.title': { en: 'Mount Crumpit Cave', pt: 'A Caverna no Monte Crumpit' },
  'ch.2.title': { en: 'The Cookie Kitchen', pt: 'A Sala dos Biscoitos' },
  'ch.3.title': { en: 'The Tree of Lights', pt: 'A Árvore de Luzes' },
  'ch.4.title': { en: 'The Fireplace Stockings', pt: 'A Lareira das Meias' },
  'ch.5.title': { en: 'The Pile of Presents', pt: 'A Pilha de Presentes' },
  'ch.6.title': { en: 'The Feast and the Star', pt: 'O Banquete e a Estrela' },

  // Prologue (3 stanzas)
  'story.prologue.1': {
    en: 'High up on Mount Crumpit, where chilly winds blow,\nLived the green fuzzy Grinch, looking down at the snow.\nHe frowned at sweet Whoville, all sparkling and bright,\nWith a heart two sizes too small for the night!',
    pt: 'Lá no alto do Monte Crumpit, no vento que uiva e assovia,\nMorava o peludo Grinch, que odiava a cantoria!\nOlhando para Quemlândia, toda acesa lá no chão,\nTinha o peito apertadinho e um bem pequeno coração.',
  },
  'story.prologue.2': {
    en: '"Oh, the jingling and singing! That holiday cheer!"\nGrowled the Grinch with a grin stretching ear to green ear.\n"If I sneak down the chimney and pack up the treats,\nThere will be no more stockings, no lights, and no sweets!"',
    pt: '— Sinos, risos, luzes, doces! Que barulho de Natal!\nE o Grinch deu um sorriso, com um plano magistral:\n— Se eu levar cada presente, cada estrela e cada enfeite,\nAmanhã não tem festança, nem biscoito, nem leite!',
  },
  'story.prologue.3': {
    en: 'So he called little Max, tied a horn on his head,\nAnd got ready to load up his rickety sled.\n"Come along, trusty pup, on the tips of our toes!\nLet our silly grand caper begin — off it goes!"',
    pt: 'Chamou logo o cãozinho Max, pôs nele um chifre de rena,\nPreparou seu grande saco nessa noite tão serena.\n— Vamos lá, meu bom amigo, na pontinha do pé, sem som!\nNossa grande travessura vai começar neste tom!',
  },

  // Chapter 1 rhymes
  'ch.1.intro': {
    en: "Before we zoom down from the snowy steep height,\nWe must pack up the sled so each piece fits just right!\nGrab the red Santa hat, grab the sack and the gear —\nFit them snug in the sled so we're ready to steer!",
    pt: 'Antes de descer o monte, vamos o trenó arrumar,\nCada peça do disfarce no seu certo e bom lugar!\nGorro, corda, saco e tudo, bem guardado e bem certinho —\nAjude o Grinch e o Max a encaixar com jeitinho!',
  },
  'ch.1.kidsHint': {
    en: 'Tap a bright piece and place it on its matching shape!',
    pt: 'Toque na peça colorida e leve para o desenho igual!',
  },
  'ch.1.win': {
    en: 'Every piece is packed tight, and sweet Max gives a bark!\nWith a crooked red hat, off they zip through the dark!\nDown the snowy steep hill goes the rickety sleigh,\nStraight to sleepy warm Whoville, hooray — and away!',
    pt: 'Trenó pronto, saco firme, Max abana a cauda no ar!\nCom o gorro bem tortinho, já podemos deslizar!\nLá vão eles monte abaixo, levantando a neve fria,\nRumo às casas de Quemlândia nessa noite de magia!',
  },

  // Chapter 2 rhymes
  'ch.2.intro': {
    en: 'First stop is the kitchen, all cozy and sweet,\nWith cute Santa cookies laid out as a treat!\nTiptoe softly and glide on the slippery floor,\nSnag each gingerbread cookie without creaking a door!',
    pt: 'Primeira parada: a cozinha quentinha e cheia de cheiro!\nTem biscoito de Papai Noel no balcão inteiro!\nPise leve, bem mansinho, sem fazer nenhum barulho,\nPegue todos os biscoitos sem cair em nenhum embrulho!',
  },
  'ch.2.kidsHint': {
    en: "Tap only the Santa cookies! Let's count: one, two, three!",
    pt: 'Toque só nos biscoitos de Papai Noel! Vamos contar: um, dois, três!',
  },
  'ch.2.win': {
    en: 'Crunch, crunch! Oh, what spice — cinnamon, ginger, and glaze!\nThe Grinch took a nibble and paused in a daze.\n"Hmm, how funny," he whispered, "that flavor\'s quite nice!"\nStill he tucked them away — though he gave Max a slice!',
    pt: 'Nham-nham-nham! Que crocância, com açúcar e canela!\nO Grinch provou um pedacinho olhando pela janela.\n"Que estranho", ele pensou, "esse doce é até gostoso..."\nMas guardou tudo no saco com um passo bem manhoso!',
  },

  // Chapter 3 rhymes
  'ch.3.intro': {
    en: 'Oh, what a tall crooked tree, glowing brighter than day!\nWith bulbs red and yellow and blue on display!\nTap the switches and bulbs till the twinkling is done —\nTurn off every bright sparkle, yes, every last one!',
    pt: 'Uau, que árvore gigante, toda cheia de esplendor!\nPisca-pisca acendendo, cada luz de uma cor!\nToque certo nas luzinhas para o brilho apagar —\nDeixe o pinheiro quietinho, sem nenhuma luz piscar!',
  },
  'ch.3.kidsHint': {
    en: 'Tap the lights that match the glowing color on the sack!',
    pt: 'Toque nas luzinhas da cor que está brilhando no saco!',
  },
  'ch.3.win': {
    en: 'Blink, blink, out! Every wire is rolled up in a ball!\nNot a twinkle or shimmer is left on the wall.\nThe Grinch looked at the tree, feeling oddly a bit gray —\nIt had looked rather pretty… still, he packed it away!',
    pt: 'Plim, plim, plim! Apagaram, e o fio inteiro enrolou!\nSó o reflexo da lua na bola verde ficou.\nO Grinch olhou a árvore e sentiu um leve aperto —\nEra tão linda acesa… mas o saco está bem perto!',
  },

  // Chapter 4 rhymes
  'ch.4.intro': {
    en: 'By the warm cozy fireplace, hung up in a row,\nAre the colorful stockings with stripes and a bow!\nLook closely at patterns, each color and clue —\nFind the right tricky order and pull them right through!',
    pt: 'Na lareira quentinha, bem perto do fogo a dançar,\nEstão todas as meias esperando o presente chegar!\nOlhe bem para as cores, preste muita atenção:\nDescubra a ordem certa para tirá-las de montão!',
  },
  'ch.4.kidsHint': {
    en: 'Which stocking matches here? Tap the matching stocking!',
    pt: 'Qual meia combina aqui? Toque na meia igual!',
  },
  'ch.4.win': {
    en: 'Zoop! Down came the stockings, not one left to sway!\nThe Grinch did a chuckle and tucked them away.\nThen he spotted a tiny pink sock with a heart —\nSo he folded it gently, and set it apart.',
    pt: 'Zupt! As meias sumiram, limpinha ficou a lareira!\nE o Grinch riu baixinho da própria brincadeira.\nMas viu uma meia bem pequenina, bordada com um coração,\nE a guardou bem devagar, com cuidado na sua mão.',
  },

  // Chapter 5 rhymes
  'ch.5.intro': {
    en: 'What a mountain of presents with ribbons tied neat —\nBig boxes and small ones piled high by his feet!\nPack each tricky shape neatly inside the big sack,\nSo not one single ribbon sticks out of the back!',
    pt: 'Olha a pilha enorme de presentes cheios de laço!\nBolas, caixas, pacotes, ocupando todo espaço!\nVamos encher o grande saco sem deixar nada sobrar —\nEncaixe cada presente no seu jeitinho de ficar!',
  },
  'ch.5.kidsHint': {
    en: 'Put each present into its matching shape in the sack!',
    pt: 'Coloque cada presente na forma igualzinha do saco!',
  },
  'ch.5.win': {
    en: 'Every present fit snug! The big sack grew so round,\nFull of drums, trains, and puzzles — not making a sound!\nThe Grinch tied the knot and gave out a soft sigh:\n"How much love can one ribbon and paper box tie?"',
    pt: 'Coube tudo direitinho! O saco inchou feito balão!\nCom tambores, bonecas, trens e pião!\nO Grinch puxou a corda, quase sem acreditar:\n— Como cabe tanto carinho numa caixa de embrulhar?',
  },

  // Chapter 6 rhymes
  'ch.6.intro': {
    en: 'At last, the grand table — the feast of the year!\nWith sweet pudding, Who-roast, and the bright Star right here!\nTeam up with sweet Max, find the path as you go —\nGrab the feast and the Star with its wonderful glow!',
    pt: 'Chegamos à mesa da ceia, que banquete especial!\nTem pudim, grande assado e a Estrela do Natal!\nCom o Max ao seu lado, faça o caminho brilhante —\nPegue a ceia e a estrela, esse tesouro cintilante!',
  },
  'ch.6.kidsHint': {
    en: 'Pick from smallest to biggest — then tap the big golden star!',
    pt: 'Pegue do menor para o maior — e depois toque na grande estrela!',
  },
  'ch.6.win': {
    en: "The bright Golden Star lit the Grinch's green hand!\nNot a crumb was left sitting across the whole land!\n\"We did it, dear Max! Now the feast's on our sled!\"\nYet a curious quiet grew inside of his head.",
    pt: 'A Estrela Dourada brilhou forte em sua mão!\nNem um farelo sobrou na mesa do grande salão!\n— Conseguimos, meu Max! O Natal todo eu levei!\nMas... por que o silêncio não me faz sentir um rei?',
  },

  // Epilogue (3 stanzas)
  'story.epilogue.1': {
    en: 'High up on Mount Crumpit, as morning broke bright,\nThe Grinch cupped his ear, waiting for crying and fright.\nInstead, rising up from the valley below,\nCame a joyful sweet song through the shimmering snow!',
    pt: 'No alto do Monte Crumpit, quando o sol foi acordar,\nO Grinch pôs a orelha pra ouvir a cidade chorar.\nMas em vez de tristeza, subiu pelo vento e pelo ar\nUma música linda de todos juntos a cantar!',
  },
  'story.epilogue.2': {
    en: 'With no ribbons, no cookies, no shiny new toys,\nSweet Whoville still sang full of laughter and joys!\nThe Grinch gasped in wonder: "Could Christmas be more?\nMaybe Christmas," he smiled, "doesn\'t come from a store!"',
    pt: 'Sem presentes, sem luzes, sem laço e sem festão,\nO Natal ainda vivia em cada abraço e canção!\nO Grinch então entendeu, com um sorriso verdadeiro:\n— O Natal não é nas coisas, é amar o ano inteiro!',
  },
  'story.epilogue.3': {
    en: 'Thump-thump! In his chest, his small heart gave a leap —\nOne, two, three sizes bigger, warm, glowing, and deep!\nDown the mountain he zoomed to bring everything back,\nSharing cookies and hugs from his overflowing sack!',
    pt: 'Tum-tum! Tum-tum! Seu coração começou a crescer —\nUm, dois, três tamanhos, cheio de alegria e prazer!\nDesceu o monte no trenó, devolvendo tudo com calor,\nE celebrou com Quemlândia o maior Natal de amor!',
  },

  // Gentle encouragement rhymes (non-punitive feedback)
  'react.nudge.1': {
    en: "Oops, that spot's a bit tight! Try another cozy corner — you'll get it just right!",
    pt: 'Ops, não cabe ali não! Tente em outro cantinho com atenção!',
  },
  'react.nudge.2': {
    en: 'No rush, take a peek! Follow the golden glow for the spot that you seek!',
    pt: 'Calma, não faz mal! Olhe o brilho dourado — ele mostra o sinal!',
  },
  'react.nudge.3': {
    en: 'Whoopsie-daisy, what a slide! Give it one more try — Max is right by your side!',
    pt: 'Hihi, que escorregão! Vamos tentar de novo, campeão!',
  },
  'react.nudge.4': {
    en: "Almost there, clever friend! One tiny step more and we'll make it to the end!",
    pt: 'Quase lá, meu amigo! Max e eu estamos bem aqui contigo!',
  },

  // Joyful short celebration rhymes
  'react.cheer.1': {
    en: 'Hooray, what a snap! Even little Max wants to wiggle and clap!',
    pt: 'Isso mesmo, que genial! Você joga de um jeito sensacional!',
  },
  'react.cheer.2': {
    en: 'Bling-bling, right in place! Look at that smile on your clever bright face!',
    pt: 'Plim-plim, certinho no lugar! Até o Max começou a pular!',
  },
  'react.cheer.3': {
    en: 'Whoa, slick as can be! You solved that tricky spot faster than me!',
    pt: 'Uau, que jogada brilhante! Você passou num instante!',
  },
  'react.cheer.4': {
    en: "Ho-ho, into the sack! You're a holiday hero — and right on track!",
    pt: 'Hoho, direto pro sacão! Você tem muita imaginação!',
  },
};

export const i18n = createI18n({ dict });
export const t = (id, values) => i18n.t(id, values);
