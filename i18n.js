(() => {
  const codes=['zh-Hans','zh-Hant','en','fr','ja','de','es','ko']
  const names=['简体中文','繁體中文','English','Français','日本語','Deutsch','Español','한국어']
  // Each message follows the order of codes. Numbered slots allow reordering.
  const messages={
    language:["语言", "語言", "Language", "Langue", "言語", "Sprache", "Idioma", "언어"],
    auto:["跟随系统", "跟隨系統", "System default", "Langue du système", "システム設定", "Systemsprache", "Idioma del sistema", "시스템 언어"],
    loading:["正在铺设糖果赛道…", "正在鋪設糖果賽道…", "Building the candy track…", "Préparation du circuit…", "コースを準備中…", "Strecke wird aufgebaut…", "Preparando el circuito…", "트랙 준비 중…"],
    canvas:["糖果拉力赛 3D 赛道", "糖果拉力賽 3D 賽道", "Bonbon Rally 3D track", "Circuit 3D de Bonbon Rally", "ボンボンラリー 3D コース", "Bonbon Rally 3D-Strecke", "Circuito 3D de Bonbon Rally", "봉봉 랠리 3D 트랙"],
    help:["操作说明", "操作說明", "Controls", "Commandes", "操作方法", "Steuerung", "Controles", "조작법"],
    sound:["切换声音", "切換聲音", "Toggle sound", "Activer ou couper le son", "サウンド切替", "Ton umschalten", "Activar o silenciar sonido", "소리 켜기/끄기"],
    pause:["暂停", "暫停", "Pause", "Pause", "一時停止", "Pause", "Pausa", "일시 정지"],
    race:["开始比赛", "開始比賽", "Start race", "Départ", "レース開始", "Starten", "Empezar", "레이스 시작"],
    demo:["自动驾驶", "自動駕駛", "Autopilot", "Pilote auto", "自動運転", "Autopilot", "Piloto auto", "자동 운전"],
    takeover:["接管驾驶", "接管駕駛", "Take control", "Prendre le volant", "手動運転", "Übernehmen", "Tomar el control", "직접 운전"],
    left:["左转", "左轉", "Turn left", "À gauche", "左折", "Links", "Izquierda", "좌회전"],
    right:["右转", "右轉", "Turn right", "À droite", "右折", "Rechts", "Derecha", "우회전"],
    brake:["刹车", "煞車", "Brake", "Frein", "ブレーキ", "Bremse", "Freno", "브레이크"],
    drift:["漂移", "甩尾", "Drift", "Déraper", "ドリフト", "Drift", "Derrape", "드리프트"],
    space:["全空间", "全空間", "VR", "RV", "VR", "VR", "RV", "VR"],
    go:["出发！", "出發！", "GO!", "GO !", "スタート！", "LOS!", "¡YA!", "출발!"],
    names:["你,泡泡,葡萄,芒果,薄荷,蜜柑", "你,泡泡,葡萄,芒果,薄荷,蜜柑", "You,Bubble,Grape,Mango,Mint,Tangerine", "Vous,Bulle,Raisin,Mangue,Menthe,Mandarine", "あなた,バブル,グレープ,マンゴー,ミント,みかん", "Du,Blase,Traube,Mango,Minze,Mandarine", "Tú,Burbuja,Uva,Mango,Menta,Mandarina", "나,버블,포도,망고,민트,귤"],
    pad:["加速！", "加速！", "Boost!", "Turbo !", "加速！", "Turbo!", "¡Turbo!", "가속!"],
    jump:["飞跃！", "飛躍！", "Jump!", "Saut !", "ジャンプ！", "Sprung!", "¡Salto!", "점프!"],
    charge:["满星加速！", "滿星加速！", "Star boost!", "Turbo étoile !", "スター加速！", "Sternen-Turbo!", "¡Turbo estelar!", "별 부스트!"],
    driftBoost:["漂移加速！", "甩尾加速！", "Drift boost!", "Turbo dérapage !", "ドリフト加速！", "Drift-Turbo!", "¡Turbo de derrape!", "드리프트 부스트!"],
    final:["最后一圈！", "最後一圈！", "Final lap!", "Dernier tour !", "最終ラップ！", "Letzte Runde!", "¡Última vuelta!", "마지막 바퀴!"],
    lap:["第 {0} 圈", "第 {0} 圈", "Lap {0}", "Tour {0}", "{0} 周目", "Runde {0}", "Vuelta {0}", "{0}바퀴째"],
    manual:["已接管", "已接管", "You're driving", "À vous de jouer", "手動運転中", "Du fährst", "Tú conduces", "직접 운전 중"],
    champion:["冠军！", "冠軍！", "Champion!", "Victoire !", "優勝！", "Sieg!", "¡Victoria!", "우승!"],
    place:["第 {0} 名", "第 {0} 名", "Place {0}", "Place {0}", "{0} 位", "Platz {0}", "Puesto {0}", "{0}위"],
    assisted:["辅助驾驶 · 总用时", "輔助駕駛 · 總用時", "Assisted time", "Temps avec aide", "アシスト総時間", "Mit Hilfe · Zeit", "Tiempo con ayuda", "보조 주행 시간"],
    total:["手动驾驶 · 总用时", "手動駕駛 · 總用時", "Manual time", "Temps manuel", "手動総時間", "Manuell · Zeit", "Tiempo manual", "직접 운전 시간"],
    stars:["收集星星", "收集星星", "Stars collected", "Étoiles récoltées", "集めた星", "Gesammelte Sterne", "Estrellas recogidas", "수집한 별"],
    record:["刷新个人纪录！", "刷新個人紀錄！", "New personal best!", "Nouveau record personnel !", "自己ベスト更新！", "Neue Bestzeit!", "¡Nuevo récord personal!", "개인 기록 경신!"],
    noRecord:["本场使用了自动驾驶，不计入手动纪录。", "本場使用了自動駕駛，不計入手動紀錄。", "Autopilot was used. This time won't count toward your manual record.", "Le pilote automatique a été utilisé. Ce temps ne compte pas pour le record manuel.", "自動運転を使用したため、手動運転の記録には含まれません。", "Mit Autopilot gefahren. Die Zeit zählt nicht für deine manuelle Bestzeit.", "Usaste el piloto automático. Este tiempo no cuenta para el récord manual.", "자동 운전을 사용해 직접 운전 기록에 포함되지 않습니다."],
    best:["手动最佳", "手動最佳", "Manual best", "Record manuel", "手動ベスト", "Manuelle Bestzeit", "Récord manual", "직접 운전 최고 기록"],
    again:["再跑一场", "再跑一場", "Race again", "Rejouer", "もう一度", "Noch einmal", "Otra carrera", "다시 달리기"],
    home:["回到起点", "回到起點", "Back to start", "Retour au départ", "スタートに戻る", "Zum Start", "Volver al inicio", "처음으로"],
    guide:["驾驶指南", "駕駛指南", "Driving guide", "Guide de conduite", "運転ガイド", "Fahranleitung", "Guía de conducción", "운전 가이드"],
    ready:["发车准备", "準備出發", "Get ready", "Au départ", "スタート準備", "Startklar", "Prepárate", "출발 준비"],
    paused:["比赛暂停", "比賽暫停", "Race paused", "Course en pause", "一時停止中", "Rennpause", "Carrera en pausa", "레이스 일시 정지"],
    steer:["左右转向", "左右轉向", "Steer", "Tourner", "ハンドル操作", "Lenken", "Girar", "방향 전환"],
    holdDrift:["按住漂移", "按住甩尾", "Hold to drift", "Dérapage", "ドリフト長押し", "Driften", "Derrapar", "드리프트 유지"],
    combo:["转向 + 空格", "轉向 + 空白鍵", "Steer + Space", "Virage + Espace", "旋回 + スペース", "Lenken + Leertaste", "Giro + Espacio", "회전 + 스페이스"],
    toggleAuto:["自动驾驶 / 接管", "自動駕駛 / 接管", "Toggle autopilot", "Pilote auto / manuel", "自動 / 手動", "Autopilot an/aus", "Alternar piloto", "자동 / 직접 운전"],
    togglePause:["暂停 / 继续", "暫停 / 繼續", "Pause / resume", "Pause / reprise", "一時停止 / 再開", "Pause / Weiter", "Pausa / continuar", "일시 정지 / 계속"],
    howDrift:["赛车自动前进。弯道里按住漂移，火花变蓝后松开可加速。", "賽車自動前進。轉彎時按住甩尾，火花變藍後放開即可加速。", "The car accelerates automatically. Hold Drift while turning and release when the sparks turn blue for a boost.", "La voiture accélère seule. Maintenez Déraper en virage et relâchez quand les étincelles deviennent bleues pour accélérer.", "車は自動で加速します。カーブでドリフトを押し続け、火花が青くなったら離すと加速します。", "Das Auto beschleunigt von selbst. Halte Drift in Kurven gedrückt und lass bei blauen Funken los, um zu beschleunigen.", "El coche acelera solo. Mantén Derrape al girar y suelta cuando las chispas sean azules para acelerar.", "자동으로 가속합니다. 회전 중 드리프트를 누르다가 불꽃이 파랗게 변하면 놓아 가속하세요."],
    howStars:["集齐 5 颗星或驶上箭头板也能加速。紫色板可以起跳。", "集齊 5 顆星或駛上箭頭板也能加速。紫色板可以起跳。", "Collect 5 stars or hit an arrow pad to boost. Purple pads launch you into the air.", "Ramassez 5 étoiles ou roulez sur les flèches pour accélérer. Les plaques violettes font sauter.", "星を5個集めるか矢印のパネルで加速。紫のパネルでジャンプします。", "Sammle 5 Sterne oder fahre über Pfeile für einen Turbo. Lila Felder lassen dich springen.", "Recoge 5 estrellas o pasa por las flechas para acelerar. Las plataformas moradas te hacen saltar.", "별 5개를 모으거나 화살표 발판을 밟으면 가속하고 보라색 발판을 밟으면 점프합니다."],
    track:["赛道", "賽道", "Track", "Circuit", "コース", "Strecke", "Circuito", "트랙"],
    castle:["糖霜城堡", "糖霜城堡", "Frosting Castle", "Château sucré", "お菓子の城", "Zuckerschloss", "Castillo de azúcar", "설탕 성"],
    format:["赛制", "賽制", "Format", "Format", "ルール", "Modus", "Formato", "경기 방식"],
    rules:["6 辆车 · {0} 圈", "6 輛車 · {0} 圈", "6 cars · {0} laps", "6 voitures · {0} tours", "6 台 · {0} 周", "6 Autos · {0} Runden", "6 coches · {0} vueltas", "6대 · {0}바퀴"],
    elapsed:["当前用时", "目前用時", "Elapsed time", "Temps écoulé", "経過時間", "Fahrzeit", "Tiempo", "경과 시간"],
    ok:["知道了", "知道了", "Got it", "Compris", "了解", "Verstanden", "Entendido", "확인"],
    resume:["继续比赛", "繼續比賽", "Resume", "Reprendre", "レース再開", "Weiter", "Continuar", "계속하기"],
    restart:["重新开始", "重新開始", "Restart", "Recommencer", "やり直す", "Neustart", "Reiniciar", "다시 시작"],
    webgl:["无法启动 3D 画面，请开启 WebGL 2 硬件加速后重试。", "無法啟動 3D 畫面，請啟用 WebGL 2 硬體加速後重試。", "Enable WebGL 2 hardware acceleration and try again.", "Activez l’accélération matérielle WebGL 2 et réessayez.", "WebGL 2 のハードウェアアクセラレーションを有効にしてください。", "Aktiviere die WebGL-2-Hardwarebeschleunigung und versuche es erneut.", "Activa la aceleración por hardware de WebGL 2 e inténtalo de nuevo.", "WebGL 2 하드웨어 가속을 켜고 다시 시도하세요."],
    settings:["全空间 · 设置", "全空間 · 設定", "VR settings", "Réglages RV", "VR 設定", "VR-Optionen", "Ajustes RV", "VR 설정"],
    cockpit:["全空间驾驶室", "全空間駕駛艙", "VR cockpit", "Pilotage en RV", "VR コックピット", "VR-Cockpit", "Cabina de RV", "VR 운전석"],
    intro:["坐稳，面向正前方。双拳握住即全油门，哪边低就往哪边转。松手刹车。转弯时双拳同抬或同压可漂移，回位结束。", "坐穩，面向正前方。雙拳握住即全油門，哪邊低就往哪邊轉。鬆手煞車。轉彎時雙拳同抬或同壓可甩尾，回位結束。", "Sit facing forward. Close both fists for full throttle. Lower one fist to steer that way. Open a hand to brake. Raise or lower both fists in a turn to drift, then return to center.", "Asseyez-vous face à la piste. Serrez les poings pour accélérer à fond. Baissez un poing pour tourner de ce côté. Ouvrez une main pour freiner. En virage, levez ou baissez les deux poings pour déraper, puis recentrez-les.", "正面を向いて座り、両手を握ると全開です。低い手の方向に曲がり、片手を開くとブレーキ。旋回中に両手を一緒に上げ下げするとドリフトし、元の高さに戻すと終了します。", "Setz dich mit Blick nach vorn hin. Beide Fäuste schließen für Vollgas. Senke eine Faust, um dorthin zu lenken. Öffne eine Hand zum Bremsen. Hebe oder senke in Kurven beide Fäuste zum Driften und bring sie dann zurück.", "Siéntate mirando al frente. Cierra los puños para acelerar a fondo. Baja un puño para girar hacia ese lado. Abre una mano para frenar. En curvas, sube o baja ambos puños para derrapar y vuelve a la altura inicial.", "정면을 보고 앉아 양손을 쥐면 최대 가속합니다. 낮은 손 쪽으로 회전하고 한 손을 펴면 제동합니다. 회전 중 두 손을 함께 올리거나 내리면 드리프트하고 원래 높이로 돌아오면 끝납니다."],
    notes:["视差 100% 使用原生眼距。渲染尺寸按推荐宽高缩放。握拳难触发时可调低阈值。转头对准右上角退出按钮，保持 1.5 秒即可退出。", "視差 100% 使用原生眼距。渲染尺寸依建議寬高縮放。握拳難觸發時可調低門檻。轉頭對準右上角退出按鈕，保持 1.5 秒即可退出。", "100% stereo uses the headset’s eye spacing. Render scale is relative to the recommended size. Lower the grip threshold if needed. To exit, aim your head at Exit for 1.5 s.", "À 100 %, l’écart des yeux est celui du casque. Le rendu est relatif à la taille conseillée. Si besoin, réduisez le seuil de prise. Pour sortir, visez Quitter avec la tête pendant 1,5 s.", "視差 100% でヘッドセットの眼幅を使用。描画倍率は推奨サイズが基準です。握りにくい場合はしきい値を下げてください。右上の終了に頭を向けて 1.5 秒で退出できます。", "100 % Stereo nutzt den Augenabstand des Headsets. Die Auflösung bezieht sich auf die empfohlene Größe. Senke bei Bedarf die Griffschwelle. Zum Beenden 1,5 s mit dem Kopf auf „Ende“ zielen.", "El 100 % usa la distancia ocular del visor. La escala se basa en el tamaño recomendado. Baja el umbral si cuesta agarrar. Apunta con la cabeza a Salir durante 1,5 s para salir.", "시차 100%는 기기 눈 간격을 사용합니다. 렌더링 배율은 권장 크기 기준입니다. 인식이 어려우면 기준을 낮추세요. 머리로 종료를 1.5초간 조준하면 나갑니다."],
    back:["返回", "返回", "Back", "Retour", "戻る", "Zurück", "Volver", "뒤로"],
    reset:["恢复默认", "還原預設", "Reset", "Réinitialiser", "初期設定", "Zurücksetzen", "Restablecer", "기본값"],
    enter:["全空间新比赛", "全空間新比賽", "New VR race", "Course en RV", "VR レース開始", "Neues VR-Rennen", "Nueva carrera en RV", "새 VR 레이스"],
    graphics:["全空间画质", "全空間畫質", "VR graphics", "Qualité RV", "VR 画質", "VR-Grafik", "Gráficos RV", "VR 화질"],
    quality:["画质优先", "畫質優先", "Quality", "Qualité", "画質優先", "Qualität", "Calidad", "화질 우선"],
    balanced:["均衡", "均衡", "Balanced", "Équilibré", "バランス", "Ausgewogen", "Equilibrado", "균형"],
    performance:["性能优先", "效能優先", "Performance", "Performance", "速度優先", "Leistung", "Rendimiento", "성능 우선"],
    qualityHelp:["更远处保留原模型，优先保持清晰度。", "更遠處保留原模型，優先保持清晰度。", "Keep distant objects sharp and detailed.", "Préserve les détails au loin.", "遠くの景色も鮮明に表示します。", "Mehr Details in der Ferne.", "Conserva los detalles a distancia.", "멀리 있는 물체도 선명하게 표시합니다."],
    balancedHelp:["保留近景细节，远景使用简化模型。", "保留近景細節，遠景使用簡化模型。", "Keep nearby detail and simplify distant scenery.", "Préserve les détails proches et simplifie le décor lointain.", "近くは細かく、遠くは簡略化します。", "Details in der Nähe, einfachere Ferne.", "Mantiene el detalle cercano y simplifica el fondo.", "가까운 물체는 자세히, 먼 배경은 단순하게 표시합니다."],
    performanceHelp:["更早简化远景，缩短装饰物绘制距离。", "更早簡化遠景，縮短裝飾物繪製距離。", "Simplify scenery sooner and draw fewer decorations.", "Simplifie plus tôt et réduit la distance d’affichage.", "背景を早めに簡略化し、描画距離を短くします。", "Weniger Details und kürzere Sichtweite für Deko.", "Simplifica antes y reduce la distancia de dibujo.", "배경을 더 빨리 단순화하고 표시 거리를 줄입니다."],
    stereo:["双目视差", "雙眼視差", "Stereo depth", "Relief", "両眼視差", "Stereotiefe", "Profundidad", "양안 시차"],
    resolution:["单眼渲染尺寸", "單眼渲染尺寸", "Scale per eye", "Échelle par œil", "片眼の描画倍率", "Skala pro Auge", "Escala por ojo", "눈별 렌더 배율"],
    curl:["握拳阈值", "握拳門檻", "Grip threshold", "Seuil de prise", "握りのしきい値", "Griffschwelle", "Umbral de agarre", "주먹 인식 기준"],
    angle:["满舵角度", "滿舵角度", "Full lock", "Angle maximal", "最大舵角", "Lenkwinkel", "Giro máximo", "최대 조향각"],
    dead:["转向死区", "轉向死區", "Dead zone", "Zone morte", "不感帯", "Totzone", "Zona muerta", "조향 데드존"],
    driftDistance:["漂移抬压距离", "甩尾升降距離", "Drift movement", "Seuil de dérapage", "ドリフト移動量", "Driftweg", "Umbral de derrape", "드리프트 이동량"],
    span:["全速拳距", "全速拳距", "Full-speed span", "Écart à fond", "全速時の手幅", "Vollgas-Abstand", "Apertura máxima", "최대 가속 간격"],
    grace:["追踪容错", "追蹤容錯", "Tracking grace", "Délai de suivi", "追跡猶予", "Tracking-Toleranz", "Margen de rastreo", "추적 유예 시간"],
    smooth:["转向平滑", "轉向平滑", "Smoothing", "Lissage", "操作の平滑化", "Lenkglättung", "Suavizado", "조향 보정"],
    variable:["拳距调速", "拳距調速", "Speed by span", "Vitesse par écart", "手幅で速度調整", "Tempo per Abstand", "Velocidad por apertura", "간격으로 가속"],
    on:["开启", "開啟", "On", "Oui", "オン", "Ein", "Sí", "켜짐"],
    off:["关闭", "關閉", "Off", "Non", "オフ", "Aus", "No", "꺼짐"],
    storage:["浏览器无法保存设置，本次仍可使用。", "瀏覽器無法儲存設定，本次仍可使用。", "Settings apply only to this session.", "Réglages valables pour cette session uniquement.", "設定は今回のみ有効です。", "Einstellungen gelten nur für diese Sitzung.", "Los ajustes solo se aplican a esta sesión.", "이번 세션에만 설정이 적용됩니다."],
    unsupported:["此浏览器不支持沉浸显示。", "此瀏覽器不支援沉浸顯示。", "This browser does not support immersive VR.", "Ce navigateur ne prend pas en charge la RV immersive.", "このブラウザは没入型 VR に対応していません。", "Dieser Browser unterstützt kein immersives VR.", "Este navegador no admite RV inmersiva.", "이 브라우저는 몰입형 VR을 지원하지 않습니다."],
    secure:["请在支持 WebXR 的头显浏览器中通过 HTTPS 或 localhost 打开。", "請在支援 WebXR 的頭戴裝置瀏覽器中透過 HTTPS 或 localhost 開啟。", "Use HTTPS or localhost in a headset browser with WebXR.", "Ouvrez via HTTPS ou localhost dans un casque compatible WebXR.", "WebXR 対応のヘッドセットで HTTPS または localhost を使用してください。", "Öffne die Seite über HTTPS oder localhost im WebXR-Browser des Headsets.", "Usa HTTPS o localhost en el navegador de un visor con WebXR.", "WebXR 지원 헤드셋에서 HTTPS 또는 localhost로 여세요."],
    denied:["无法进入全空间，请检查沉浸与手部追踪授权。", "無法進入全空間，請檢查沉浸與手部追蹤權限。", "Check VR and hand tracking permissions.", "Vérifiez les autorisations RV et le suivi des mains.", "VR とハンドトラッキングの権限を確認してください。", "Prüfe die Rechte für VR und Handtracking.", "Revisa los permisos de RV y seguimiento de manos.", "VR 및 손 추적 권한을 확인하세요."],
    charged:["蓄力完成", "蓄力完成", "Boost ready", "Turbo prêt", "チャージ完了", "Turbo bereit", "Turbo listo", "충전 완료"],
    drifting:["漂移中", "甩尾中", "Drifting", "Dérapage", "ドリフト中", "Im Drift", "Derrapando", "드리프트 중"],
    corner:["转弯漂移", "轉彎甩尾", "Corner drift", "Dérapage", "コーナードリフト", "Kurvendrift", "Derrape", "코너 드리프트"],
    center:["双拳回位加速", "雙拳回位加速", "Recenter to boost", "Revenez au centre", "元の高さで加速", "Zurück für Turbo", "Vuelve para acelerar", "원위치로 가속"],
    hold:["保持转弯蓄力", "保持轉彎蓄力", "Keep turning", "Gardez le virage", "旋回を続ける", "Weiterlenken", "Sigue girando", "계속 회전"],
    raise:["双拳同抬或同压 {0} cm", "雙拳同抬或同壓 {0} cm", "Both fists ↑↓ {0} cm", "Deux poings ↑↓ {0} cm", "両手同時に ↑↓ {0} cm", "Beide Fäuste ↑↓ {0} cm", "Ambos puños ↑↓ {0} cm", "양손 함께 ↑↓ {0} cm"],
    gripResume:["双手握拳，保持半秒继续", "雙手握拳，保持半秒繼續", "Grip both fists 0.5 s to resume", "Serrez les poings 0,5 s pour reprendre", "両手を 0.5 秒握って再開", "Beide Fäuste 0,5 s schließen zum Fortsetzen", "Cierra los puños 0,5 s para continuar", "양손을 0.5초 쥐면 계속"],
    gripStart:["双手握拳，保持半秒起跑", "雙手握拳，保持半秒起跑", "Grip both fists 0.5 s to start", "Serrez les poings 0,5 s pour démarrer", "両手を 0.5 秒握ってスタート", "Beide Fäuste 0,5 s schließen zum Start", "Cierra los puños 0,5 s para empezar", "양손을 0.5초 쥐면 출발"],
    tilt:["左手低左转，右手低右转", "左手低左轉，右手低右轉", "Lower a fist to turn that way", "Tournez du côté du poing le plus bas", "低い手の方向へ曲がる", "Zur tieferen Faust lenken", "Gira hacia el puño más bajo", "낮은 손 쪽으로 회전"],
    spread:["拉开加速，靠拢减速", "拉開加速，靠攏減速", "Wider to speed up, closer to slow", "Écartez pour accélérer, rapprochez pour ralentir", "広げて加速、狭めて減速", "Weiter für Gas, enger zum Verzögern", "Separa para acelerar, junta para frenar", "벌리면 가속, 좁히면 감속"],
    gas:["保持握拳，自动全油门", "保持握拳，自動全油門", "Keep fists closed for full speed", "Poings fermés pour accélérer à fond", "両手を握って全開", "Fäuste zu für Vollgas", "Puños cerrados para acelerar a fondo", "양손을 쥐면 최대 가속"],
    driftTip:["转弯时双拳同抬或同压漂移", "轉彎時雙拳同抬或同壓甩尾", "Turn and move both fists ↑↓ to drift", "En virage, deux poings ↑↓ pour déraper", "旋回中に両手を同時に上下でドリフト", "In Kurven beide Fäuste ↑↓ zum Driften", "En curva, ambos puños ↑↓ para derrapar", "회전 중 두 손을 함께 올리거나 내려 드리프트"],
    openHand:["松开任一手，立即刹车", "鬆開任一手，立即煞車", "Open either hand to brake", "Ouvrez une main pour freiner", "片手を開いてブレーキ", "Eine Hand öffnen zum Bremsen", "Abre una mano para frenar", "한 손을 펴면 제동"],
    lost:["未追踪", "未追蹤", "Lost", "Perdu", "未検出", "Verloren", "Sin señal", "미감지"],
    grip:["握拳", "握拳", "Grip", "Fermé", "握る", "Faust", "Cerrado", "주먹"],
    open:["松开", "鬆開", "Open", "Ouvert", "開く", "Offen", "Abierto", "펴짐"],
    hands:["左手 {0}     右手 {1}", "左手 {0}     右手 {1}", "Left {0}     Right {1}", "Gauche {0}     Droite {1}", "左 {0}     右 {1}", "Links {0}     Rechts {1}", "Izq. {0}     Der. {1}", "왼손 {0}     오른손 {1}"],
    replay:["第 {0} 名 · 松手再握拳重赛", "第 {0} 名 · 鬆手再握拳重賽", "Place {0} · Open and grip to retry", "Place {0} · Ouvrez et refermez les mains", "{0} 位 · 手を開いて握り直すと再開", "Platz {0} · Öffnen und erneut greifen", "Puesto {0} · Abre y cierra para repetir", "{0}위 · 손을 폈다 쥐면 재시작"],
    exit:["头瞄退出 1.5 秒", "頭瞄退出 1.5 秒", "Aim to exit · 1.5 s", "Quitter · 1,5 s", "頭で照準 1.5 秒で終了", "Ende · 1,5 s zielen", "Salir · 1,5 s", "머리로 조준 1.5초 종료"],
    aim:["保持对准 · 退出", "保持對準 · 退出", "Hold to exit", "Maintenez la visée", "そのままで終了", "Zum Ende halten", "Mantén la mira", "유지하면 종료"],
    stats:["上次比赛（{0}）平均 {1} FPS，95% 的帧间隔在 {2} 毫秒内。", "上次比賽（{0}）平均 {1} FPS，95% 的幀間隔在 {2} 毫秒內。", "Last race ({0}) · Average {1} FPS · 95% of frames within {2} ms", "Dernière course ({0}) · Moyenne {1} FPS · 95 % des images en {2} ms ou moins", "前回（{0}）平均 {1} FPS、95% のフレーム間隔が {2} ms 以内", "Letztes Rennen ({0}) · Ø {1} FPS · 95 % der Frames in höchstens {2} ms", "Última carrera ({0}) · Media {1} FPS · 95 % de fotogramas en {2} ms o menos", "이전 레이스({0}) 평균 {1} FPS · 프레임 간격 95%가 {2} ms 이내"],
  }
  function detect(languages){
    for(const tag of languages){
      const [base,...parts]=tag.toLowerCase().replaceAll('_','-').split('-')
      if(base==='zh'){
        const traditional=parts.includes('hant') || (!parts.includes('hans') && parts.some(x=>['tw','hk','mo'].includes(x)))
        return traditional?'zh-Hant':'zh-Hans'
      }
      if(codes.includes(base))return base
    }
    return 'en'
  }
  function format(code,key,...args){
    const text=messages[key][codes.indexOf(code)]
    return args.length?text.replace(/\{(\d+)\}/g,(_,n)=>args[n]):text
  }
  if(typeof document==='undefined'){
    module.exports={codes,messages,detect,format}
    return
  }
  const storage='rally.language'
  let choice='auto',code
  try{
    const saved=localStorage.getItem(storage)
    if(codes.includes(saved))choice=saved
  }catch{}
  const tr=(key,...args)=>format(code,key,...args)
  const selectors=[]
  function selector(select){
    selectors.push(select)
    select.add(new Option('','auto'))
    codes.forEach((id,i)=>select.add(new Option(names[i],id)))
    select.onchange=()=>{
      choice=select.value
      try{localStorage.setItem(storage,choice)}catch{}
      apply()
    }
    refresh(select)
  }
  function refresh(select){
    select.options[0].text=tr('auto')
    select.value=choice
    select.setAttribute('aria-label',tr('language'))
    select.title=tr('language')
  }
  function localize(root){
    for(const item of root.querySelectorAll('[data-text]')){
      const text=tr(item.dataset.text)
      const child=Array.from(item.childNodes).find(n=>n.nodeType===3 && n.textContent.trim())
      if(child)child.textContent=text
      else item.append(document.createTextNode(text))
    }
    for(const item of root.querySelectorAll('[data-label]')){
      const text=tr(item.dataset.label)
      item.setAttribute('aria-label',text)
      if(item.dataset.shortcut)item.title=text+' ('+item.dataset.shortcut+')'
    }
  }
  function apply(){
    code=choice==='auto'?detect(navigator.languages?.length?navigator.languages:[navigator.language||'en']):choice
    document.documentElement.lang=code
    document.title=code==='zh-Hans'?'Bonbon Rally · 糖果拉力赛':code==='zh-Hant'?'Bonbon Rally · 糖果拉力賽':'Bonbon Rally'
    localize(document)
    selectors.forEach(refresh)
    window.dispatchEvent(new Event('rallylanguage'))
  }
  window.rallyText=tr
  window.rallyLanguage={localize,selector}
  apply()
  selector(document.getElementById('language'))
  window.addEventListener('languagechange',()=>{if(choice==='auto')apply()})
})()
