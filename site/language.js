// UI strings only. Sound names and categories come from the bilingual catalog.
const englishText = Object.freeze({
  "Nitaoto · 録音して似た音を探す": "Nitaoto · Record and find similar sounds",
  "身近な音を最長5秒録音して、似た音を探してみよう。波形やスペクトログラムを見ながら、録音した音と候補を聴き比べられます。": "Record up to five seconds of audio and find similar sounds. Listen to each match and compare waveforms and spectrograms.",
  "この音、何に似てる？": "What does it sound like?",
  "最長5秒の録音で、1,530種類から似た音を探せます。": "Record up to 5 seconds to find matches among 1,530 sound types.",
  "録音時間（秒）": "Recording time in seconds",
  "録音を始める": "Start recording",
  "キャンセル": "Cancel",
  "録音は端末内で比較します。ファイルへの保存や外部への送信は行いません。": "Your recording stays on this device. It is never saved or uploaded.",
  "収録音で楽しむ": "Explore without recording",
  "聴き比べを始める": "Start listening",
  "お気に入り": "Favorites",
  "探索履歴": "History",
  "オフラインで使えるAndroid版": "Use Nitaoto offline on Android",
  "音源と検索機能をまとめてダウンロードできます。": "Download the app with the full sound collection and search tools.",
  "Android版を入手": "Get the Android app",
  "似ている音": "Similar sounds",
  "録音を消す": "Discard",
  "AI検索を利用できなかったため、音域と強弱の近い音を表示しています。": "AI search is unavailable. These matches are based on frequency and loudness.",
  "録音した音": "Your recording",
  "再生": "Play",
  "再生できませんでした。ブラウザと通信状態をご確認ください。": "Playback failed. Check your browser and internet connection.",
  "参考候補を見る": "Show suggestions",
  "録り直す": "Record again",
  "候補を選ぶと、Bが切り替わります。": "Choose a match to change sound B.",
  "似ている音の候補": "Similar sounds",
  "周囲の雑音を考慮する": "Account for background noise",
  "音の比較": "Sound comparison",
  "Bの録音情報と出典": "Recording details and credits for B",
  "ホームを離れると、録音した音は消えます。": "Leaving Home discards your recording.",
  "聴き比べ · Nitaoto": "Listen · Nitaoto",
  "聴き比べ": "Listen",
  "前の組へ": "Previous pair",
  "ペアをシャッフル": "Shuffle pairs",
  "AとBの両方を入れ替える": "Replace both A and B",
  "Aを選ぶ": "Choose A",
  "AとBを聴いて、Bが何の音か当ててみよう。": "Listen to A and B. Can you identify B?",
  "Bの正体を見る": "Reveal sound B",
  "Bだけシャッフル": "Shuffle B only",
  "Aを固定して、似た音からBを選び直す": "Keep A and choose another similar sound for B",
  "Aと音域や強弱が近い音から選びます。": "Match A by frequency and loudness.",
  "音の一覧 · Nitaoto": "Catalog · Nitaoto",
  "音の一覧": "Catalog",
  "録音の表示範囲": "Recordings to show",
  "すべて": "All",
  "履歴を残す": "Keep history",
  "履歴を消去": "Clear history",
  "一覧や録音検索で最後まで聴いた収録音を、新しい順に30件まで表示します。": "Your last 30 completed plays from the catalog and recording search appear here, newest first.",
  "音の名前・分類・録音者・ID": "Name, category, creator or ID",
  "出典": "Credits",
  "音を検索": "Search sounds",
  "絞り込み": "Filters",
  "音の分類": "Sound category",
  "すべての分類": "All categories",
  "新着の録音のみ": "New recordings only",
  "検索条件をクリア": "Clear filters",
  "一覧へ": "View list",
  "録音の一覧を読み込んでいます…": "Loading the catalog…",
  "録音を選んでください": "Choose a recording",
  "録音一覧": "Recordings",
  "前のページ": "Previous page",
  "前へ": "Previous",
  "次のページ": "Next page",
  "次へ": "Next",
  "すべての音を見る": "Show all sounds",
  "録音を選ぶ": "Clip",
  "再生位置": "Playback position",
  "音量": "Volume",
  "前の音": "Previous",
  "次の音": "Next",
  "似た音を探す": "Find similar sounds",
  "録音情報と出典": "Recording details and credits",
  "音の分析方法・出典・保存内容": "Sound analysis, credits and saved data",
  "ホームで録音して探す": "Recording and searching on Home",
  "録音は0.5秒から5秒まで。5秒たつと自動で停止します。音がはっきり聞こえる区間が選ばれたときは、「全体で探す」で録音全体を使えます。": "Record for 0.5 to 5 seconds. Recording stops automatically after 5 seconds. If the app selects a shorter interval, choose “Use full recording” to search again with the entire clip.",
  "YAMNetで録音の特徴を取り出し、収録音とのコサイン類似度を100倍して四捨五入します。同じ種類からは最も近い録音だけを残し、上位5種類を表示します。「周囲の雑音を考慮する」をオンにすると、収録音にピンクノイズを加えた場合も比較し、高い方の類似度を使います。": "YAMNet extracts features from your recording. We multiply the cosine similarity to each catalog clip by 100 and round to the nearest integer. We keep the closest match per sound type and show the top five. With background noise enabled, we also compare your recording with a version of each catalog clip mixed with pink noise and use the higher score.",
  "モデルを利用できないときは、下記の「聴き比べ」と同じ音域と強弱の点数で検索します。": "If the model is unavailable, the search uses the same frequency and loudness score as the listening game.",
  "音の一覧と聴き比べ": "The catalog and listening game",
  "「似た音を探す」では、音の特徴を捉えるモデル「YAMNet」を使い、Aに近い音を3種類選びます。Aと同じ種類の音や、録音者名が同じ音は除きます。": "“Find similar sounds” uses YAMNet to select three sound types close to A. It excludes clips of the same type or credited to the same recordist as A.",
  "聴き比べの点数は、音域と強弱がどれくらい似ているかを100点満点で表します。候補を選ぶ方法とは異なるため、点数の高い順に並ぶとは限りません。": "The listening game scores the overlap in frequency and loudness distributions out of 100. The order of the matches can differ from the order of these scores.",
  "「Bだけシャッフル」では、Aを固定し、音域と強弱が近い上位8種類からBを選び直します。": "“Shuffle B only” keeps A and chooses a new B from the eight sound types with the closest frequency and loudness profiles.",
  "グラフの見方": "Reading the charts",
  "波形": "Waveform",
  "録音を12.5ミリ秒ずつに区切り、各区間の波形の最小値から最大値までを縦線で描きます。横軸は時間です。縦線が長いほど、波形の振れ幅が大きいことを示します。": "Each vertical line spans the lowest and highest sample values in a 12.5 ms interval. Time runs from left to right. Longer lines indicate larger swings in amplitude.",
  "スペクトログラム": "Spectrogram",
  "音を短い区間ごとに周波数成分に分け、その強さを色で表します。横軸は時間、縦軸は周波数です。上ほど高い音を示し、強い音ほど明るく表示されます。": "The spectrogram shows how the strength of each frequency changes over time. Higher frequencies appear near the top. Brighter colors indicate stronger components.",
  "音域の割合": "Bands",
  "低音（250 Hz未満）、中音（250 Hz以上、2 kHz未満）、高音（2 kHz以上）のエネルギーが録音全体に占める割合です。AとBのそれぞれで合計が100%になります。": "The bars show the share of energy in low frequencies (below 250 Hz), mids (250 Hz to below 2 kHz) and highs (2 kHz and above). The shares for each recording add up to 100%.",
  "計算の詳細": "Calculation details",
  "再生用の音声をモノラル、サンプリング周波数32 kHzで解析します。短い録音では、グラフの末尾の斜線部分を計算に含めません。": "We analyze mono audio sampled at 32 kHz. Hatched areas after the end of a short clip are excluded.",
  "周波数の分析": "Frequency analysis",
  "32ミリ秒（1,024サンプル）の区間を12.5ミリ秒ずつずらし、ハン窓をかけて短時間フーリエ変換（STFT）を行います。各周波数の振幅を2乗し、録音全体で足し合わせて音域ごとのエネルギーを求めます。": "We apply a Hann window to 1,024 samples (32 ms) every 12.5 ms and compute a short-time Fourier transform (STFT). We square the magnitudes and sum them over the recording to calculate the energy in each band.",
  "スペクトログラムの色": "Spectrogram colors",
  "62.5 Hzから16 kHzまでを対数目盛りで48帯域に分けます。隣り合う2区間を1組とし、各帯域の最大振幅をデシベルに換算します。振幅1を0 dBとして、−85 dBから−15 dBの範囲を64段階の色で表します。": "We divide 62.5 Hz to 16 kHz into 48 logarithmic bands. For each pair of adjacent frames we take the largest magnitude in each band and convert it to decibels, with an amplitude of 1 at 0 dB. We map −85 to −15 dB to 64 color levels.",
  "音の一覧での候補の検索": "How the catalog finds matches",
  "録音全体を16 kHzに変換し、YAMNetで抽出した1,024次元の特徴を時間方向に平均します。特徴ベクトルのコサイン類似度を求め、種類ごとに最も近い録音を残します。候補にはAndroid版の「音の一覧」と同じ検索結果を使用します。": "We resample each full clip at 16 kHz, average its 1,024 YAMNet features over time and compare the vectors using cosine similarity. We keep the closest clip per sound type. The web and Android catalogs use the same precomputed matches.",
  "聴き比べの点数": "How the listening game scores similarity",
  "周波数を25帯域に分けてエネルギーの割合を求めます。強弱は25ミリ秒ごとに測り、最も強い区間を基準に12段階に分けて、それぞれの時間の割合を求めます。各区分でAとBの小さい方の割合を足し、音域と強弱それぞれの重なりを整数の百分率にします。2つの平均を四捨五入した値が類似度です。音が鳴る順番は点数に影響しません。": "We measure the share of energy in 25 frequency bands. Every 25 ms we also measure loudness relative to the loudest interval and group it into 12 levels. For each distribution we add the smaller share from A and B in every bin, then round to a whole percentage. The score is the rounded average of the two percentages. The order of sounds does not affect this score.",
  "録音の出典と利用条件": "Sources and terms of use",
  "Web版とAndroid版1.0.0は、同じ__COUNT__を使用しています。「録音情報と出典」から原題、録音者、配布ページ、利用条件を確認できます。「聴き比べ」では「Bの正体を見る」を押すと、両方の出典が表示されます。": "The web app and Android version 1.0.0 share 2,594 recordings across 1,530 sound types. Open “Recording details and credits” to see the original title, creator, source and terms. In Listen, choose “Reveal sound B” to see credits for both clips.",
  "録音には、CC0、CC BY 3.0、CC BY 4.0、パブリックドメインのものがあります。再利用する際は、録音ごとの利用条件や補足をご確認ください。": "The collection includes CC0, CC BY 3.0, CC BY 4.0 and public domain recordings. Check each clip’s terms and notes before reuse.",
  "聴き比べやすいように録音の一部を切り出し、音量を調整してモノラルのOgg形式に変換しています。再生時には、録音ごとの音量差を抑えるため、−24 LUFSを目安に音量を調整します。": "We trim clips, adjust their levels and convert them to mono Ogg audio. Playback targets −24 LUFS to reduce differences in loudness.",
  "（Work With Soundsを含む）": " (including Work With Sounds)",
  "米国国立公園局": "US National Park Service",
  "（イエローストーン国立公園）": " (Yellowstone National Park)",
  "FSD50Kの録音は収録時の名義と利用条件を記載しています。配布ページの表示が異なる場合はその内容も併記しています。": "FSD50K credits reflect the names and terms recorded when the dataset was compiled. Where the source page differs, we also show its listing.",
  "録音検索には": "Recording search uses the ",
  "YAMNetの特徴抽出モデル": "YAMNet feature extractor",
  "と": " and ",
  "）を使用しています。": ").",
  "このブラウザに保存する情報": "What this browser saves",
  "マイクの音声とその特徴量は端末内で処理し、外部には送信しません。録音を消す、録り直す、またはホームから別のページへ移動すると破棄します。検索用データや候補の音源、グラフの読み込みには通信が必要です。": "Your recording and its features stay on this device. They are discarded when you clear the recording, record again or leave Home. An internet connection is needed to load the search data, catalog clips and charts.",
  "お気に入りと探索履歴のほか、言語、配色と「履歴を残す」の設定を保存します。": "This browser saves your favorites, listening history, language, theme and history preference.",
  "「音の一覧」とホームの録音検索で最後まで聴いた収録音は、新しい順に30件まで履歴に残ります。「似た音を探す」で再生したBは、最後まで聴いて正体を確認したときだけ履歴に残ります。": "History keeps up to 30 catalog clips played to the end in Catalog or on Home, newest first. In “Find similar sounds”, B is added only after you finish listening and reveal its name.",
  "「探索履歴」で「履歴を残す」をオフにすると、以後の再生は記録されません。「履歴を消去」を押しても、お気に入りは残ります。": "Turn off “Keep history” to stop logging future plays. Clearing history leaves your favorites intact.",
  "「聴き比べ」の再開": "Resuming the listening game",
  "同じタブで「聴き比べ」に戻ると、最後に開いた組から再開できます。組み合わせと「Bだけシャッフル」の直近の候補は、このタブを開いている間だけ保存します。「聴き比べ」ページでの再生は履歴に残りません。": "Return to Listen in the same tab to resume the last pair. The tab remembers the pairs and recent choices for “Shuffle B only” until you close it. Plays in Listen do not appear in your history.",
  "似た音を聴き比べる": "Compare similar sounds",
  "閉じる": "Close",
  "候補の選び方": "How matches are chosen",
  "YAMNetでAに近い音を3種類選びます。Aと同じ種類の音や、録音者名が同じ音は除きます。点数は音域と強弱で計算するため、候補の順番と異なることがあります。": "YAMNet selects three sound types close to A, excluding A’s type and recordist. The score compares frequency and loudness, so matches may appear out of score order.",
  "Bの候補": "Choices for B",
  "Bに似た音を探す": "Find sounds like B",
  "続きから聴く": "Resume listening",
  "このブラウザでは録音できません。HTTPSで開くか、別のブラウザをお試しください。": "Recording is unavailable here. Open the site over HTTPS or try another browser.",
  "マイクを確認中…": "Checking microphone…",
  "マイクの準備中": "Getting ready",
  "ブラウザでマイクの使用を許可してください。": "Allow microphone access in your browser.",
  "マイクの接続が切れました。接続を確認して録り直してください。": "Microphone disconnected. Check the connection and record again.",
  "マイクから音を取得できませんでした。録り直してください。": "No audio came through. Try recording again.",
  "秒　・　5秒で自動停止": " s · Stops at 5 s",
  "録音が中断されました。録り直してください。": "Recording was interrupted. Please try again.",
  "録音中": "Recording",
  "0.0秒　・　5秒で自動停止": "0.0 s · Stops at 5 s",
  "停止して探す": "Stop and search",
  "録音にはマイクの許可が必要です。ブラウザのサイト設定をご確認ください。ほかの機能は許可なしで使えます。": "Allow microphone access in your browser’s site settings to record. You can still use Listen and Catalog without a microphone.",
  "マイクを使用できません。接続やほかのアプリでの使用状況をご確認ください。": "Microphone unavailable. Check the connection and whether another app is using it.",
  "比較中…": "Comparing…",
  "似た音を探しています": "Finding similar sounds",
  "録音した音の特徴を調べています。": "Analyzing your recording.",
  "0.5秒以上録音してください。": "Record at least 0.5 seconds of sound.",
  "音の一覧を読み込めませんでした。通信状態を確認してお試しください。": "Could not load the catalog. Check your connection and try again.",
  "録音を分析できませんでした。通信状態を確認してもう一度お試しください。": "Could not analyze the recording. Check your connection and try again.",
  "このブラウザでは音を分析できません。別のブラウザをお試しください。": "This browser cannot analyze audio. Try another browser.",
  "音を分析できませんでした。再読み込みしてお試しください。": "Audio analysis failed. Reload the page and try again.",
  "初回は検索用データの読み込みに時間がかかります。": "The first search may take a moment while the data loads.",
  "録音全体を使用中": "Using the full recording",
  "秒": " s",
  "選んだ区間で探す": "Use selected part",
  "全体で探す": "Use full recording",
  "選んだ区間": "Selected part",
  "録音を確認": "Check recording",
  "音の変化が少ない録音です。探している音が聞こえるか、再生して確かめてください。": "This recording has little variation. Play it back to check that you can hear the sound you wanted.",
  "似た特徴の音が多く、候補を絞り込めませんでした。参考として聴き比べてください。": "Many sounds share these features. Listen to compare the suggestions.",
  "短い録音では候補が変わりやすくなります。音が続く場合は少し長めに録音してみてください。": "Results can vary for short recordings. Try recording for longer if the sound continues.",
  "候補": "Match",
  "類似度": "Similarity",
  "お気に入りを解除": "Remove favorite",
  "Bをお気に入りに": "Save B",
  "停止": "Stop",
  "ページを離れたため録音をキャンセルしました。": "Recording canceled because you left the page.",
  "もう一度": "Replay",
  "もう一度再生": "Play again",
  "音を再生できませんでした。通信状態を確認して、もう一度お試しください。": "Playback failed. Check your connection and try again.",
  "音の名前を見ながら、もう一度聴き比べられます。": "Listen again with both names visible.",
  "Bの名前を隠す": "Hide B’s name",
  "B　何の音？": "B　What is it?",
  "似た音を選べませんでした。もう一度お試しください。": "No similar sound found. Please try again.",
  "音の組み合わせを変更できませんでした。もう一度シャッフルしてください。": "Could not change the pair. Try shuffling again.",
  "波形の振れ幅は音の強さを表します。": "Larger swings indicate a stronger signal.",
  "グラフを押すと、同じ位置に線が出ます。": "Tap a chart to mark the same time on both.",
  "秒 · 同じ位置を押すと線が消えます。": " s · Tap the same point to clear the marker.",
  "位置を選んでいません。左右の矢印キーで移動できます。": "No time selected. Use the left and right arrow keys to move.",
  "秒。Deleteキーで線を消せます。": " s. Press Delete to clear the marker.",
  "低音": "Low",
  "中音": "Mid",
  "高音": "High",
  "音のエネルギーを3つの音域に分けて示します。低音は250 Hz未満、中音は250 Hz以上かつ2 kHz未満、高音は2 kHz以上です。": "Energy by frequency band. Low is below 250 Hz, mid is 250 Hz to below 2 kHz and high is 2 kHz and above.",
  "グラフを読み込んでいます…": "Loading charts…",
  "グラフを読み込めませんでした。": "Could not load charts.",
  "再読み込み": "Reload",
  "お気に入りから外す": "Remove from favorites",
  "お気に入りに追加": "Add to favorites",
  "保存済み": "Saved",
  "お気に入りはまだありません。音を選んで「お気に入り」を押すと、ここに追加できます。": "No favorites yet. Choose a sound and tap “Favorite” to save it here.",
  "探索履歴はまだありません。「すべて」から音を選び、最後まで聴いてみましょう。": "No history yet. Choose a sound in All and play it to the end.",
  "履歴はオフです。記録するには「履歴を残す」をオンにしてください。": "History is off. Turn on “Keep history” to record future plays.",
  "該当する録音がありません。キーワードや絞り込み条件を変えてみてください。": "No matching recordings. Try a different keyword or filter.",
  "探索履歴をすべて消去しますか？ お気に入りは残ります。": "Clear your entire listening history? Your favorites will be kept.",
  "一時停止": "Pause",
  "録音": "Clip",
  "検索結果": "Results",
  "音の種類": "Sound type",
  "音を読み込めませんでした。通信状態を確認して、もう一度お試しください。": "Could not load audio. Check your connection and try again.",
  "何の音？": "What is it?",
  "この録音は掲載を終了しました。ほかの音をお楽しみください。": "This recording is no longer available. Try another sound.",
  "録音者": "Recordist",
  "掲載アカウント": "Account",
  "指定表記": "Required credit",
  "配布ページの表示（2026年12月）": "Source listing (December 2026)",
  "リミックス元": "Remix source",
  "収録時の名義": "Original credit",
  "自動": "Auto",
  "ライト": "Light",
  "ダーク": "Dark",
  "配色を変更。現在は": "Change theme. Current theme is ",
  "このブラウザでは、お気に入り、探索履歴、設定を保存できません。ページを離れると変更内容は失われます。": "This browser cannot save favorites, history or preferences. Changes will be lost when you leave the page.",
  "端末に合わせる": "Use device theme",
  "音が小さすぎます。マイクを音に近づけて録り直してください。": "Recording too quiet. Move the microphone closer and try again.",
  "本文へ移動": "Skip to content",
  "ホーム": "Home",
  "メインメニュー": "Main menu",
  "Nitaoto ホーム": "Nitaoto home",
  "音域と強弱の類似度": "Frequency and loudness similarity",
  "グラフの種類": "Chart type",
  "（Google、TensorFlow Authors、": " (Google, TensorFlow Authors, ",
  "（": " (",
  "）": ")",
  "、": ", "
});

const language = (() => {
 const key='nitaoto_language';
 const read=()=>{try{return localStorage.getItem(key)}catch{return null}};
 let current=read()==='en'?'en':'ja';
 document.documentElement.lang=current;
 // Bind static markup before page scripts create catalog entries or audio controls.
 // Retain text nodes instead of rebuilding the DOM so focus, icons and forms survive.
 const labels=[];
 function bind(){
  const walker=document.createTreeWalker(document,NodeFilter.SHOW_TEXT);
  while(walker.nextNode()){
   const node=walker.currentNode;
   if(node.parentElement.closest('script,style,svg,.language'))continue;
   const value=node.data,source=value.trim();
   if(Object.hasOwn(englishText,source)){
    labels.push(()=>{node.data=value.replace(source,tr(source))});
   }
  }
  for(const el of document.querySelectorAll('[title],[aria-label],[placeholder],meta[name=description]')){
   for(const attr of ['title','aria-label','placeholder','content']){
    const value=el.getAttribute(attr);
    if(value&&Object.hasOwn(englishText,value))labels.push(()=>el.setAttribute(attr,tr(value)));
   }
  }
  for(const button of document.querySelectorAll('.language')){
   button.onclick=()=>{
    const tag=current==='ja'?'en':'ja';
    try{localStorage.setItem(key,tag)}catch{}
    apply(tag);
   };
  }
  paint();
 }
 function paint(){
  document.documentElement.lang=current;
  for(const update of labels)update();
  for(const button of document.querySelectorAll('.language')){
   button.lang=current==='ja'?'en':'ja';
   button.textContent=current==='ja'?'English':'日本語';
   button.title=current==='ja'?'Switch to English':'日本語に切り替える';
  }
 }
 function apply(tag){
  if(current===tag)return;
  current=tag;paint();
  document.dispatchEvent(new Event('languagechange'));
 }
 window.addEventListener('storage',e=>{if(e.key===key)apply(e.newValue==='en'?'en':'ja')});
 window.addEventListener('pageshow',e=>{
  if(e.persisted&&read())apply(read()==='en'?'en':'ja');
 });
 return {bind,get en(){return current==='en'}};
})();
function tr(source){return language.en ? englishText[source]??source : source}
function soundName(record){return language.en ? record.en : record.ja}

// Error text may already be on screen when the user changes language.
function refreshMessage(element){
 const value=element.textContent;
 if(!value)return;
 const source=Object.keys(englishText).find(key=>key===value||englishText[key]===value);
 if(source)element.textContent=tr(source);
}
