/* Stayra — демо-каталог жилья (вымышленные данные). Реальный каталог придёт из бэкенда. */
(function(){
  var TYPES={flat:'Квартира',house:'Дом',room:'Комната',hotel:'Отель',hostel:'Хостел'};
  var TYPE_PLURAL={flat:'Квартиры',house:'Дома',room:'Комнаты',hotel:'Отели',hostel:'Хостелы'};
  var AMEN={wifi:'Wi-Fi',kitchen:'Кухня',ac:'Кондиционер',parking:'Парковка',washer:'Стиральная машина',tv:'Телевизор',breakfast:'Завтрак'};
  var CITY_IMG={'Москва':'moscow','Санкт-Петербург':'spb','Сочи':'sochi','Казань':'kazan','Калининград':'kaliningrad','Нижний Новгород':'nn'};
  /* [id,type,title,city,area,price,rating,reviews,guests,beds,amenities,instant,verified,host,quality,responseMin,cancelPct,x,y] */
  var ROWS=[
    ['l1','flat','Светлая квартира у Маяковской','Москва','Тверской район · 6 мин до метро Маяковская',4200,4.9,23,2,'1 спальня','wifi,kitchen,ac,washer',1,1,'Анна Соколова',92,12,1,46,38],
    ['l2','flat','Студия у Патриарших','Москва','Пресненский район · 8 мин до метро Баррикадная',3800,4.7,31,2,'студия','wifi,kitchen,tv',1,0,'Игорь Беляев',81,25,3,35,50],
    ['l3','house','Дом в Подмосковье с баней','Москва','Истра · 55 км от центра',9500,4.8,14,8,'4 спальни','wifi,kitchen,parking,washer',0,1,'Анна Соколова',88,40,2,12,22],
    ['l4','room','Комната в сталинке у ВДНХ','Москва','Алексеевский район · 5 мин до метро ВДНХ',1900,4.5,17,2,'1 кровать','wifi,kitchen',0,0,'Денис Крылов',70,55,5,72,18],
    ['l5','hostel','Хостел «Тёплый угол»','Москва','Басманный район · 7 мин до метро Бауманская',900,4.4,52,1,'койко-места','wifi,kitchen,washer',1,0,'Ирина Лебедева',76,20,4,62,56],
    ['l6','flat','Студия на Петроградке','Санкт-Петербург','Петроградская сторона · 4 мин до метро Горьковская',3100,4.8,41,2,'студия','wifi,kitchen,washer',1,1,'Анна Соколова',90,10,1,40,36],
    ['l7','flat','Квартира у Невского с видом на двор','Санкт-Петербург','Центральный район · 3 мин до метро Маяковская',3900,4.6,28,3,'1 спальня','wifi,kitchen,ac',1,0,'Игорь Беляев',79,30,3,58,52],
    ['l8','hotel','Отель «Невский дом»','Санкт-Петербург','Адмиралтейский район · 5 мин до Исаакиевского собора',4800,4.7,120,3,'24 номера','wifi,breakfast,ac,tv',1,1,'Ирина Лебедева',89,8,2,30,60],
    ['l9','hostel','Хостел «Литейный»','Санкт-Петербург','Центральный район · 4 мин до метро Чернышевская',1000,4.5,64,1,'койко-места','wifi,kitchen',0,0,'Ирина Лебедева',72,35,4,72,34],
    ['l10','room','Комната в доме на канале Грибоедова','Санкт-Петербург','Центральный район · 6 мин до Спаса на Крови',2200,4.6,19,2,'1 кровать','wifi,kitchen,washer',0,0,'Денис Крылов',74,45,3,24,44],
    ['l11','flat','Апартаменты в Адлере, 400 м до моря','Сочи','Адлер · 400 м до моря',5400,4.7,58,4,'2 спальни','wifi,kitchen,ac,parking',1,1,'Мария Орлова',87,18,2,70,66],
    ['l12','house','Дом в Красной Поляне','Сочи','Красная Поляна · 5 мин до подъёмника',9800,4.9,19,8,'4 спальни','wifi,kitchen,parking,washer,tv',0,1,'Мария Орлова',91,22,1,25,22],
    ['l13','hotel','Отель «Адлер Парк»','Сочи','Адлер · 10 мин до Олимпийского парка',5200,4.6,210,3,'60 номеров','wifi,breakfast,ac,parking',1,1,'Ирина Лебедева',85,9,3,48,48],
    ['l14','flat','Квартира у набережной в центре Сочи','Сочи','Центральный район · 3 мин до набережной',4600,4.5,36,3,'1 спальня','wifi,ac,kitchen',1,0,'Игорь Беляев',77,28,4,30,40],
    ['l15','hostel','Хостел «Волна»','Сочи','Центральный район · 8 мин до моря',1100,4.3,47,1,'койко-места','wifi,kitchen',1,0,'Ирина Лебедева',68,40,6,58,30],
    ['l16','flat','Квартира у улицы Баумана','Казань','Центр · 5 мин до Кремля',2900,4.8,34,4,'2 спальни','wifi,kitchen,washer',1,0,'Игорь Беляев',86,14,2,50,45],
    ['l17','room','Комната в центре Казани','Казань','Вахитовский район · 8 мин до метро',1800,4.5,9,2,'1 кровать','wifi',0,1,'Денис Крылов',71,50,4,34,62],
    ['l18','hotel','Отель «Кремлёвский»','Казань','Кремлёвская набережная · 3 мин до Кремля',4200,4.7,98,3,'18 номеров','wifi,breakfast,ac',1,1,'Ирина Лебедева',88,10,2,60,28],
    ['l19','house','Дом у озера Кабан','Казань','Ново-Савиновский район · 15 мин до центра',6800,4.6,11,6,'3 спальни','wifi,kitchen,parking',0,0,'Анна Соколова',78,60,3,22,30],
    ['l20','flat','Квартира у Кафедрального собора','Калининград','остров Канта · 3 мин пешком до собора',2700,4.7,16,3,'1 спальня','wifi,kitchen',1,1,'Денис Крылов',84,16,1,50,42],
    ['l21','house','Дом на берегу, Калининград','Калининград','Побережье · 120 м до воды',6200,5.0,7,6,'3 спальни','wifi,kitchen,parking,washer',0,1,'Анна Соколова',93,20,0,20,26],
    ['l22','hostel','Хостел «Балтика»','Калининград','Центральный район · 6 мин до Королевских ворот',950,4.4,38,1,'койко-места','wifi,kitchen',0,0,'Ирина Лебедева',73,38,5,66,56],
    ['l23','flat','Лофт на Большой Покровской','Нижний Новгород','Центр · 2 мин до Большой Покровской',3400,4.6,12,3,'1 спальня','wifi,kitchen,ac',1,0,'Мария Орлова',80,24,2,44,40],
    ['l24','hotel','Отель «Стрелка»','Нижний Новгород','Нижегородский район · 7 мин до Стрелки',3900,4.5,76,3,'12 номеров','wifi,breakfast,tv',0,1,'Ирина Лебедева',82,15,3,30,55]
  ];
  function rooms(type,price){
    if(type==='hotel') return [{id:'std',name:'Стандарт',price:price,left:5,guests:2},{id:'imp',name:'Улучшенный',price:Math.round(price*1.4/100)*100,left:2,guests:3}];
    if(type==='hostel') return [{id:'b8',name:'Койко-место в 8-местном',price:Math.round(price*0.8/50)*50,left:7,guests:1,perPerson:true},{id:'b4',name:'Койко-место в 4-местном',price:price,left:3,guests:1,perPerson:true},{id:'priv',name:'Отдельная комната',price:Math.round(price*2.4/100)*100,left:1,guests:2}];
    return null;
  }
  var photographed=['l7', 'l11', 'l2', 'l12', 'l16', 'l20', 'l3', 'l1', 'l6', 'l14', 'l19', 'l21'];
  var petFriendly=['l11', 'l2', 'l12', 'l20', 'l3', 'l6', 'l14'];
  var LISTINGS=ROWS.map(function(r){
    var city=r[3], town='img/'+CITY_IMG[city]+'.jpg';
    var photos=photographed.includes(r[0])?['img/rooms/'+r[0]+'-0.jpg','img/rooms/'+r[0]+'-1.jpg',town]:[town];
    return {id:r[0],pets:petFriendly.includes(r[0]),type:r[1],title:r[2],city:city,area:r[4],price:r[5],rating:r[6],reviews:r[7],guests:r[8],beds:r[9],amen:r[10].split(','),instant:!!r[11],verified:!!r[12],host:r[13],quality:r[14],resp:r[15],cancel:r[16],x:r[17],y:r[18],photos:photos,img:photos[0],rooms:rooms(r[1],r[5])};
  });
  /* Порядок выдачи (каркас): качество карточки, рейтинг, скорость ответа, доля отмен, мгновенное бронирование. Платных мест нет.
     Веса демонстрационные, итоговые решаются отдельно. */
  function rankScore(l){
    var resp=Math.max(0,100-l.resp*1.2), canc=Math.max(0,100-l.cancel*10);
    return 0.35*l.quality+0.25*(l.rating/5*100)+0.15*resp+0.10*canc+0.15*(l.instant?100:0);
  }
  function byId(id){ for(var i=0;i<LISTINGS.length;i++) if(LISTINGS[i].id===id) return LISTINGS[i]; return null; }
  /* Цена проживания: для хостельных мест цена считается на человека */
  function stay(l,roomId,nights,guests){
    var unit=l.price, per=false;
    if(l.rooms){ var r=l.rooms.filter(function(x){return x.id===roomId;})[0]||l.rooms[0]; unit=r.price; per=!!r.perPerson; }
    var total=unit*nights*(per?Math.max(1,guests):1);
    return {unit:unit,perPerson:per,total:total};
  }
  // Выбираем минимальную цену за ночь для всей группы, с учётом вместимости.
  function offer(l,guests){
    if(!l.rooms) return guests<=l.guests ? {price:l.price} : null;
    return l.rooms.filter(function(r){return r.left>0 && guests<=r.guests;})
      .map(function(r){return {room:r.id,price:stay(l,r.id,1,guests).total};})
      .sort(function(a,b){return a.price-b.price;})[0] || null;
  }
  var favs={
    get:function(){ return Stayra.store.get('stayra.favs',[]); },
    has:function(id){ return this.get().indexOf(id)>-1; },
    toggle:function(id){ var f=this.get(), i=f.indexOf(id); if(i>-1) f.splice(i,1); else f.push(id); Stayra.store.set('stayra.favs',f); return i===-1; }
  };
  window.StayraData={TYPES:TYPES,TYPE_PLURAL:TYPE_PLURAL,AMEN:AMEN,LISTINGS:LISTINGS,rankScore:rankScore,byId:byId,offer:offer,stay:stay,favs:favs,CITY_IMG:CITY_IMG};
})();
