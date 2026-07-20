/* =========================================================
   World Football 3D — nations & squad data
   All 211 FIFA member associations, grouped by confederation.
   Squads are procedurally generated (fictional players) with
   a deterministic seed per country, so every squad is stable.
   ========================================================= */

'use strict';

/* ---- name pools by cultural style ---- */
const NAME_POOLS = {
  anglo:   { f:['James','Harry','Jack','Mason','Tyler','Jordan','Callum','Marcus','Reece','Dwayne','Kyle','Aaron','Trent','Cole'],
             l:['Walker','Smith','Johnson','Brooks','Turner','Mitchell','Hughes','Barnes','Palmer','Grant','Reid','Foster','Dawson','Bailey'] },
  celtic:  { f:['Sean','Liam','Ciaran','Ewan','Rhys','Owen','Declan','Connor','Gareth','Niall','Callum','Aiden','Lewis','Dylan'],
             l:["O'Brien",'Murphy','Kelly','McGregor','Evans','Griffiths','Doyle','Campbell','Ferguson','Byrne','Llewellyn','Kennedy','MacLeod','Quinn'] },
  hispanic:{ f:['Carlos','Diego','Javier','Sergio','Mateo','Andres','Luis','Rodrigo','Pablo','Gonzalo','Emiliano','Nicolas','Facundo','Alvaro'],
             l:['Garcia','Rodriguez','Fernandez','Lopez','Martinez','Sanchez','Torres','Ramirez','Vargas','Herrera','Castillo','Rojas','Morales','Delgado'] },
  lusophone:{f:['Joao','Pedro','Tiago','Rafael','Bruno','Gustavo','Vinicius','Thiago','Matheus','Caio','Renato','Everton','Douglas','Luan'],
             l:['Silva','Santos','Oliveira','Souza','Pereira','Costa','Almeida','Carvalho','Ribeiro','Ferreira','Barbosa','Moreira','Cardoso','Teixeira'] },
  french:  { f:['Antoine','Hugo','Theo','Lucas','Maxime','Julien','Romain','Baptiste','Clement','Florian','Adrien','Mathis','Enzo','Remy'],
             l:['Dubois','Lefevre','Moreau','Fournier','Girard','Bonnet','Lambert','Rousseau','Vincent','Mercier','Blanc','Garnier','Faure','Chevalier'] },
  arabic:  { f:['Mohammed','Ahmed','Youssef','Omar','Karim','Khaled','Hamza','Tarek','Sami','Walid','Riyad','Nabil','Ismail','Zakaria'],
             l:['Al-Sayed','Benali','Haddad','Mansour','Farouk','Cherif','Abdallah','El-Amin','Kassem','Sabri','Zidan','Nasri','Bakr','Othman'] },
  turkish: { f:['Mehmet','Emre','Burak','Cenk','Hakan','Arda','Ozan','Serkan','Volkan','Kerem','Yusuf','Halil','Baris','Tolga'],
             l:['Yilmaz','Kaya','Demir','Sahin','Celik','Aydin','Ozturk','Arslan','Dogan','Kilic','Aslan','Cetin','Koc','Erdogan'] },
  persian: { f:['Ali','Reza','Mehdi','Saeed','Hossein','Amir','Sardar','Kaveh','Omid','Farhad','Navid','Babak','Ramin','Milad'],
             l:['Azmoun','Jahanbakhsh','Rezaei','Karimi','Hosseini','Ghorbani','Taremi','Ansari','Ebrahimi','Moradi','Norouzi','Sadeghi','Kazemi','Rahimi'] },
  centralasian:{f:['Timur','Ruslan','Eldor','Bakhtiyor','Sardor','Aziz','Nursultan','Daniyar','Farrukh','Jasur','Otabek','Islom','Sherzod','Bekzod'],
             l:['Shomurodov','Akhmedov','Nazarov','Rashidov','Ismailov','Yusupov','Karimov','Turaev','Bekov','Saidov','Mirzaev','Tashkentov','Alimov','Kadyrov'] },
  slavicE: { f:['Aleksandr','Dmitri','Sergei','Artem','Nikita','Andrei','Maksim','Igor','Pavel','Roman','Denis','Vladislav','Yegor','Kirill'],
             l:['Ivanov','Petrov','Smirnov','Kuznetsov','Sokolov','Popov','Volkov','Morozov','Fedorov','Orlov','Zakharov','Belov','Titov','Golovin'] },
  slavicW: { f:['Jakub','Tomas','Marek','Lukas','Patryk','Kamil','Michal','Ondrej','Piotr','Filip','Dominik','Wojciech','Radek','Milan'],
             l:['Kowalski','Nowak','Novotny','Svoboda','Dvorak','Zielinski','Kral','Prochazka','Szymanski','Horvath','Urban','Kovac','Wisniewski','Cerny'] },
  balkan:  { f:['Luka','Marko','Nikola','Stefan','Dusan','Ivan','Ante','Josip','Milos','Petar','Bojan','Zoran','Dario','Mateo'],
             l:['Jovanovic','Petrovic','Kovacevic','Markovic','Nikolic','Babic','Horvat','Vukovic','Ilic','Stojanovic','Peric','Matic','Radic','Simic'] },
  albanian:{ f:['Arber','Endrit','Blerim','Valon','Granit','Ardian','Elseid','Fisnik','Lorik','Kreshnik','Bujar','Dren','Altin','Ermal'],
             l:['Berisha','Shala','Krasniqi','Gashi','Hoxha','Rama','Kelmendi','Basha','Aliu','Morina','Bytyqi','Zeka','Dushku','Leka'] },
  nordic:  { f:['Erik','Lars','Magnus','Anders','Jesper','Viktor','Emil','Oskar','Henrik','Rasmus','Kasper','Joakim','Sindre','Mikkel'],
             l:['Andersen','Johansson','Nielsen','Larsen','Berg','Lindgren','Dahl','Eriksen','Halvorsen','Nygaard','Sorensen','Holm','Lund','Bakke'] },
  finnic:  { f:['Teemu','Juha','Mika','Antti','Jari','Sami','Ville','Eero','Marko','Toni','Kalev','Rasmus','Otto','Lauri'],
             l:['Korhonen','Virtanen','Makinen','Nieminen','Laine','Heikkinen','Jarvinen','Salmi','Tamm','Kask','Saar','Lehtonen','Rantanen','Peets'] },
  baltic:  { f:['Mantas','Darius','Edgars','Kristaps','Arturs','Vytautas','Rokas','Janis','Maris','Tomas','Deividas','Lukas','Ricards','Gustas'],
             l:['Kazlauskas','Petrauskas','Ozols','Berzins','Jankauskas','Balodis','Kalnins','Zukauskas','Vitols','Urbonas','Liepins','Stankevicius','Eglitis','Butkus'] },
  german:  { f:['Lukas','Felix','Jonas','Leon','Niklas','Florian','Tobias','Maximilian','Timo','Kai','Marco','Pascal','Nico','Fabian'],
             l:['Muller','Schmidt','Fischer','Weber','Wagner','Becker','Hoffmann','Schulz','Koch','Richter','Klein','Wolf','Neumann','Braun'] },
  dutch:   { f:['Daan','Sven','Jeroen','Thijs','Lars','Bram','Niels','Ruben','Wout','Joris','Stan','Teun','Koen','Milan'],
             l:['de Jong','van Dijk','Bakker','Visser','Smit','de Vries','Jansen','Mulder','van den Berg','Vermeulen','de Boer','Kuipers','Willems','Hendriks'] },
  italian: { f:['Alessandro','Matteo','Lorenzo','Federico','Davide','Riccardo','Nicolo','Gianluca','Simone','Marco','Andrea','Tommaso','Stefano','Luca'],
             l:['Rossi','Bianchi','Romano','Esposito','Ricci','Marino','Greco','Conti','Gallo','Moretti','Barbieri','Rinaldi','Caruso','Ferrari'] },
  greek:   { f:['Giorgos','Dimitris','Nikos','Kostas','Vasilis','Panagiotis','Christos','Stavros','Alexis','Petros','Andreas','Thanasis','Ilias','Spyros'],
             l:['Papadopoulos','Nikolaou','Georgiou','Dimitriou','Antoniou','Karagiannis','Vlachos','Makris','Economou','Christou','Pavlidis','Stefanou','Alexiou','Rossis'] },
  hungarian:{f:['Bence','Adam','Balazs','Peter','Gergo','Zoltan','Attila','Daniel','Marton','Krisztian','Levente','Tamas','Roland','Dominik'],
             l:['Nagy','Kovacs','Toth','Szabo','Horvath','Varga','Kiss','Molnar','Nemeth','Farkas','Balogh','Papp','Lakatos','Szalai'] },
  romanian:{ f:['Andrei','Mihai','Ionut','Alexandru','Florin','Cristian','Razvan','Gabriel','Vlad','Bogdan','Nicusor','Stefan','Adrian','Darius'],
             l:['Popescu','Ionescu','Popa','Stan','Dumitru','Stoica','Gheorghe','Constantin','Marin','Tudor','Radu','Munteanu','Ciobanu','Vasile'] },
  hebrew:  { f:['Eran','Tomer','Omri','Yossi','Gal','Dor','Itay','Nadav','Lior','Alon','Oren','Tal','Shai','Idan'],
             l:['Cohen','Levi','Mizrahi','Peretz','Biton','Dahan','Avraham','Friedman','Azoulay','Malka','Gabay','Ohana','Shapira','Amar'] },
  westafrican:{f:['Mamadou','Ibrahima','Sadio','Ousmane','Cheikh','Moussa','Abdoulaye','Seydou','Idrissa','Boubacar','Lamine','Yaya','Souleymane','Amadou'],
             l:['Traore','Diallo','Kone','Toure','Keita','Cisse','Diarra','Sissoko','Coulibaly','Camara','Doumbia','Sanogo','Fofana','Bamba'] },
  nigerian:{ f:['Chukwu','Emeka','Oluwaseun','Kelechi','Obinna','Chinedu','Ifeanyi','Segun','Tunde','Uche','Femi','Nnamdi','Kola','Adama'],
             l:['Okafor','Adeyemi','Okonkwo','Balogun','Eze','Nwankwo','Adebayo','Obi','Chukwueze','Ndidi','Olawale','Ikenna','Osei','Mensah'] },
  eastafrican:{f:['Juma','Baraka','Abdi','Hassan','Mwangi','Kiprotich','Tesfaye','Dawit','Yonas','Peter','Emmanuel','Joseph','Salim','Rashid'],
             l:['Odhiambo','Wanyama','Okello','Mwakalebela','Gebre','Tadesse','Abebe','Mohamed','Otieno','Kamau','Ssebulime','Nsubuga','Mworia','Haile'] },
  southernafrican:{f:['Thabo','Sipho','Kagiso','Tendai','Percy','Lucky','Themba','Bongani','Katlego','Munyaradzi','Mmusi','Tapiwa','Sifiso','Lebo'],
             l:['Dlamini','Ndlovu','Mokoena','Khumalo','Moyo','Banda','Ncube','Sithole','Mabaso','Chirwa','Phiri','Zwane','Mahlangu','Tshabalala'] },
  chinese: { f:['Wei','Jian','Lei','Hao','Ming','Chao','Peng','Tao','Bin','Feng','Yang','Jun','Kai','Long'],
             l:['Wang','Li','Zhang','Liu','Chen','Yang','Huang','Zhao','Wu','Zhou','Xu','Sun','Ma','Lin'] },
  japanese:{ f:['Takumi','Kaoru','Daichi','Ritsu','Hiroki','Yuto','Kenta','Shota','Sota','Riku','Haruki','Wataru','Keisuke','Ayase'],
             l:['Tanaka','Sato','Suzuki','Takahashi','Watanabe','Ito','Yamamoto','Nakamura','Kobayashi','Kato','Yoshida','Yamada','Sasaki','Endo'] },
  korean:  { f:['Min-jae','Ji-sung','Heung-min','Kang-in','Woo-young','Seung-ho','Dong-won','Hyun-woo','Jae-sung','In-beom','Young-woo','Sang-ho','Tae-hwan','Jin-su'],
             l:['Kim','Lee','Park','Choi','Jung','Kang','Cho','Yoon','Jang','Lim','Han','Oh','Seo','Kwon'] },
  malay:   { f:['Ahmad','Faiz','Hakim','Irfan','Rizky','Andik','Bagus','Syafiq','Azmi','Danish','Putra','Ilham','Fikri','Arif'],
             l:['bin Rahman','Saputra','Pratama','Hidayat','Wijaya','Santoso','Nurdin','Kurniawan','Ramlan','Hassan','Firdaus','Zulkifli','Ismail','Halim'] },
  thai:    { f:['Chanathip','Somchai','Teerasil','Anon','Kritsada','Sarach','Supachai','Worachit','Thitipan','Narubadin','Ekanit','Pansa','Kawin','Piyaphon'],
             l:['Songkrasin','Dangda','Yooyen','Bunmathan','Chaided','Hemviboon','Waiwai','Phala','Sukjitthammakul','Kaman','Panya','Charoen','Srisai','Thong-in'] },
  viet:    { f:['Quang','Cong','Van','Duc','Minh','Tuan','Hoang','Tien','Xuan','Thanh','Huy','Khanh','Bao','Trung'],
             l:['Nguyen','Tran','Le','Pham','Hoang','Phan','Vu','Dang','Bui','Do','Ho','Ngo','Duong','Ly'] },
  southasian:{f:['Sunil','Rahul','Arjun','Vikram','Sandesh','Anirudh','Ishan','Farhan','Kamal','Nabil','Sahal','Rohit','Dinesh','Prakash'],
             l:['Chhetri','Sharma','Singh','Fernando','Perera','Rahman','Islam','Thapa','Gurung','Ahmed','Das','Kumar','Pillai','Hossain'] },
  pacific: { f:['Roy','Tuka','Semi','Manu','Sione','Ilaitia','Tevita','Josaia','Waisake','Api','Malakai','Penaia','Ratu','Samu'],
             l:['Krishna','Tuivuna','Waqa','Havili','Fifita','Kaltack','Nalisa','Taulanga','Sawani','Vaka','Rokotuiveikau','Tuiloma','Lolohea','Matagi'] },
  haitian: { f:['Jean','Wilde','Duckens','Frantzdy','Ricardo','Steven','Derrick','Carnejy','Bryan','Djimy','Fabrice','Kervens','Wesley','Pierre'],
             l:['Pierre','Nazon','Etienne','Alceus','Ade','Saba','Antoine','Jerome','Charles','Baptiste','Milien','Placide','Louis','Guillaume'] },
  ethiopian:{f:['Abebe','Getaneh','Shimelis','Dawit','Amanuel','Surafel','Gatoch','Kenean','Bereket','Mesud','Abubeker','Ame','Tafese','Fasil'],
             l:['Kebede','Bekele','Tessema','Panom','Markneh','Nasir','Gebremichael','Hailu','Tesfaye','Girma','Alemu','Worku','Desta','Mengistu'] },
};

/* ---- flag emoji helpers ---- */
function isoFlag(cc){
  const A = 0x1F1E6;
  return String.fromCodePoint(A + cc.charCodeAt(0) - 65, A + cc.charCodeAt(1) - 65);
}
const FLAG_ENG = '\u{1F3F4}\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F}';
const FLAG_SCT = '\u{1F3F4}\u{E0067}\u{E0062}\u{E0073}\u{E0063}\u{E0074}\u{E007F}';
const FLAG_WLS = '\u{1F3F4}\u{E0067}\u{E0062}\u{E0077}\u{E006C}\u{E0073}\u{E007F}';

/* ---- country table ----
   [name, iso2|null, flagOverride|null, rating, kit1, kit2, namePool, confederation]
   kit1 = shirt colour, kit2 = shorts/trim colour                        */
const RAW_COUNTRIES = [
/* ============ UEFA (55) ============ */
['England',null,FLAG_ENG,88,0xffffff,0x1a2a6c,'anglo','UEFA'],
['Scotland',null,FLAG_SCT,76,0x001b69,0xffffff,'celtic','UEFA'],
['Wales',null,FLAG_WLS,75,0xc8102e,0xffffff,'celtic','UEFA'],
['Northern Ireland',null,'☘️',70,0x008751,0xffffff,'celtic','UEFA'],
['Ireland','IE',null,74,0x169b62,0xffffff,'celtic','UEFA'],
['France','FR',null,91,0x21304d,0xffffff,'french','UEFA'],
['Germany','DE',null,87,0xffffff,0x000000,'german','UEFA'],
['Spain','ES',null,90,0xc60b1e,0x1a237e,'hispanic','UEFA'],
['Italy','IT',null,86,0x0066bf,0xffffff,'italian','UEFA'],
['Portugal','PT',null,89,0xa50044,0x006600,'lusophone','UEFA'],
['Netherlands','NL',null,87,0xff7f00,0xffffff,'dutch','UEFA'],
['Belgium','BE',null,86,0xd10214,0x000000,'french','UEFA'],
['Croatia','HR',null,84,0xffffff,0xd32f2f,'balkan','UEFA'],
['Denmark','DK',null,81,0xc8102e,0xffffff,'nordic','UEFA'],
['Switzerland','CH',null,81,0xd52b1e,0xffffff,'german','UEFA'],
['Austria','AT',null,79,0xed2939,0xffffff,'german','UEFA'],
['Poland','PL',null,78,0xffffff,0xdc143c,'slavicW','UEFA'],
['Ukraine','UA',null,79,0xffd500,0x005bbb,'slavicE','UEFA'],
['Sweden','SE',null,77,0xfecc02,0x005293,'nordic','UEFA'],
['Norway','NO',null,79,0xba0c2f,0x00205b,'nordic','UEFA'],
['Serbia','RS',null,79,0xc6363c,0xffffff,'balkan','UEFA'],
['Czechia','CZ',null,77,0xd7141a,0x11457e,'slavicW','UEFA'],
['Hungary','HU',null,76,0xcd2a3e,0xffffff,'hungarian','UEFA'],
['Türkiye','TR',null,79,0xe30a17,0xffffff,'turkish','UEFA'],
['Russia','RU',null,76,0xffffff,0x0033a0,'slavicE','UEFA'],
['Greece','GR',null,74,0xffffff,0x0d5eaf,'greek','UEFA'],
['Romania','RO',null,74,0xffd700,0x002b7f,'romanian','UEFA'],
['Slovakia','SK',null,74,0x0b4ea2,0xffffff,'slavicW','UEFA'],
['Slovenia','SI',null,74,0xffffff,0x005da4,'balkan','UEFA'],
['Albania','AL',null,72,0xe41e20,0x000000,'albanian','UEFA'],
['North Macedonia','MK',null,70,0xd20000,0xffe600,'balkan','UEFA'],
['Bosnia and Herzegovina','BA',null,73,0x002395,0xffffff,'balkan','UEFA'],
['Montenegro','ME',null,70,0xc40308,0xd3ae3b,'balkan','UEFA'],
['Iceland','IS',null,72,0x02529c,0xffffff,'nordic','UEFA'],
['Finland','FI',null,71,0xffffff,0x002f6c,'finnic','UEFA'],
['Israel','IL',null,71,0x0038b8,0xffffff,'hebrew','UEFA'],
['Georgia','GE',null,73,0xffffff,0xda291c,'slavicE','UEFA'],
['Armenia','AM',null,67,0xd90012,0xf2a800,'slavicE','UEFA'],
['Azerbaijan','AZ',null,65,0x0092bc,0xed2939,'turkish','UEFA'],
['Kazakhstan','KZ',null,65,0x00afca,0xfec50c,'centralasian','UEFA'],
['Belarus','BY',null,66,0xce1720,0x007c30,'slavicE','UEFA'],
['Bulgaria','BG',null,69,0xffffff,0x00966e,'slavicE','UEFA'],
['Cyprus','CY',null,65,0x0069b4,0xffffff,'greek','UEFA'],
['Estonia','EE',null,64,0x0072ce,0x000000,'finnic','UEFA'],
['Latvia','LV',null,62,0x9e3039,0xffffff,'baltic','UEFA'],
['Lithuania','LT',null,63,0xfdb913,0x006a44,'baltic','UEFA'],
['Luxembourg','LU',null,66,0xd50000,0x00a1de,'french','UEFA'],
['Faroe Islands','FO',null,60,0xffffff,0x003897,'nordic','UEFA'],
['Kosovo',null,'\u{1F985}',70,0x244aa5,0xd0a650,'albanian','UEFA'],
['Moldova','MD',null,61,0x003da5,0xffd200,'romanian','UEFA'],
['Malta','MT',null,60,0xcf142b,0xffffff,'italian','UEFA'],
['Andorra','AD',null,56,0x10069f,0xfedd00,'hispanic','UEFA'],
['Gibraltar','GI',null,55,0xda000c,0xffffff,'anglo','UEFA'],
['Liechtenstein','LI',null,55,0x002b7f,0xce1126,'german','UEFA'],
['San Marino','SM',null,52,0x5eb6e4,0xffffff,'italian','UEFA'],
/* ============ CONMEBOL (10) ============ */
['Argentina','AR',null,92,0x75aadb,0x000000,'hispanic','CONMEBOL'],
['Brazil','BR',null,91,0xffdc02,0x009c3b,'lusophone','CONMEBOL'],
['Uruguay','UY',null,85,0x55b5e5,0x000000,'hispanic','CONMEBOL'],
['Colombia','CO',null,84,0xfcd116,0x003893,'hispanic','CONMEBOL'],
['Ecuador','EC',null,79,0xffdd00,0x034ea2,'hispanic','CONMEBOL'],
['Chile','CL',null,77,0xd52b1e,0x0039a6,'hispanic','CONMEBOL'],
['Peru','PE',null,77,0xffffff,0xd91023,'hispanic','CONMEBOL'],
['Paraguay','PY',null,76,0xd52b1e,0x0038a8,'hispanic','CONMEBOL'],
['Venezuela','VE',null,74,0x862633,0xffffff,'hispanic','CONMEBOL'],
['Bolivia','BO',null,70,0x007934,0xffffff,'hispanic','CONMEBOL'],
/* ============ CONCACAF (35) ============ */
['United States','US',null,81,0xffffff,0x1f2a55,'anglo','CONCACAF'],
['Mexico','MX',null,82,0x006847,0xffffff,'hispanic','CONCACAF'],
['Canada','CA',null,78,0xd80621,0xffffff,'anglo','CONCACAF'],
['Costa Rica','CR',null,75,0xda291c,0x002b7f,'hispanic','CONCACAF'],
['Panama','PA',null,74,0xda121a,0x072357,'hispanic','CONCACAF'],
['Jamaica','JM',null,73,0xfed100,0x009b3a,'anglo','CONCACAF'],
['Honduras','HN',null,71,0xffffff,0x0073cf,'hispanic','CONCACAF'],
['El Salvador','SV',null,68,0x0f47af,0xffffff,'hispanic','CONCACAF'],
['Guatemala','GT',null,68,0x4997d0,0xffffff,'hispanic','CONCACAF'],
['Haiti','HT',null,68,0x00209f,0xd21034,'haitian','CONCACAF'],
['Trinidad and Tobago','TT',null,67,0xda1a35,0x000000,'anglo','CONCACAF'],
['Curaçao','CW',null,67,0x002b7f,0xf9e814,'dutch','CONCACAF'],
['Cuba','CU',null,63,0xcf142b,0x002a8f,'hispanic','CONCACAF'],
['Suriname','SR',null,65,0x377e3f,0xffffff,'dutch','CONCACAF'],
['Nicaragua','NI',null,62,0x0067c6,0xffffff,'hispanic','CONCACAF'],
['Dominican Republic','DO',null,64,0x002d62,0xce1126,'hispanic','CONCACAF'],
['Guyana','GY',null,61,0x009e49,0xffd100,'anglo','CONCACAF'],
['Bermuda','BM',null,60,0xcf142b,0x00247d,'anglo','CONCACAF'],
['Barbados','BB',null,58,0x00267f,0xffc726,'anglo','CONCACAF'],
['Antigua and Barbuda','AG',null,58,0xce1126,0x000000,'anglo','CONCACAF'],
['Saint Kitts and Nevis','KN',null,58,0x009e49,0xce1126,'anglo','CONCACAF'],
['Belize','BZ',null,57,0xce1126,0x003f87,'hispanic','CONCACAF'],
['Grenada','GD',null,57,0x007a5e,0xfcd116,'anglo','CONCACAF'],
['Saint Lucia','LC',null,56,0x66ccff,0xfcd116,'anglo','CONCACAF'],
['Saint Vincent and the Grenadines','VC',null,56,0x009e60,0xfcd116,'anglo','CONCACAF'],
['Dominica','DM',null,55,0x006b3f,0xfcd116,'anglo','CONCACAF'],
['Puerto Rico','PR',null,58,0xed0000,0x0050f0,'hispanic','CONCACAF'],
['Bahamas','BS',null,55,0x00abc9,0xfae042,'anglo','CONCACAF'],
['Aruba','AW',null,55,0x418fde,0xf9d616,'dutch','CONCACAF'],
['Cayman Islands','KY',null,54,0xce1126,0x00247d,'anglo','CONCACAF'],
['Montserrat','MS',null,56,0x00a651,0x000000,'anglo','CONCACAF'],
['British Virgin Islands','VG',null,52,0x00b04f,0xffd200,'anglo','CONCACAF'],
['US Virgin Islands','VI',null,52,0xffffff,0x002868,'anglo','CONCACAF'],
['Turks and Caicos','TC',null,51,0x00778b,0xffd100,'anglo','CONCACAF'],
['Anguilla','AI',null,50,0xff8c00,0x00247d,'anglo','CONCACAF'],
/* ============ CAF (54) ============ */
['Morocco','MA',null,84,0xc1272d,0x006233,'arabic','CAF'],
['Senegal','SN',null,82,0xffffff,0x00853f,'westafrican','CAF'],
['Egypt','EG',null,80,0xce1126,0xffffff,'arabic','CAF'],
['Nigeria','NG',null,80,0x008751,0xffffff,'nigerian','CAF'],
['Algeria','DZ',null,80,0xffffff,0x006233,'arabic','CAF'],
['Ivory Coast','CI',null,79,0xff8200,0xffffff,'westafrican','CAF'],
['Tunisia','TN',null,77,0xe70013,0xffffff,'arabic','CAF'],
['Cameroon','CM',null,78,0x007a5e,0xce1126,'westafrican','CAF'],
['Mali','ML',null,76,0xfcd116,0x14b53a,'westafrican','CAF'],
['Ghana','GH',null,76,0xffffff,0x000000,'nigerian','CAF'],
['Burkina Faso','BF',null,74,0x009e49,0xef2b2d,'westafrican','CAF'],
['DR Congo','CD',null,74,0x007fff,0xf7d618,'westafrican','CAF'],
['South Africa','ZA',null,74,0xffb612,0x007a4d,'southernafrican','CAF'],
['Cape Verde','CV',null,73,0x003893,0xcf2027,'lusophone','CAF'],
['Guinea','GN',null,72,0xce1126,0xfcd116,'westafrican','CAF'],
['Zambia','ZM',null,71,0xff7d00,0x198a00,'southernafrican','CAF'],
['Equatorial Guinea','GQ',null,68,0xe32118,0x3e9a00,'hispanic','CAF'],
['Uganda','UG',null,68,0xfcdc04,0xd90000,'eastafrican','CAF'],
['Benin','BJ',null,67,0xfcd116,0x008751,'westafrican','CAF'],
['Gabon','GA',null,69,0x009e60,0xfcd116,'westafrican','CAF'],
['Mozambique','MZ',null,68,0xd21034,0x007168,'lusophone','CAF'],
['Angola','AO',null,69,0xcc092f,0x000000,'lusophone','CAF'],
['Kenya','KE',null,66,0xbb0000,0x006600,'eastafrican','CAF'],
['Tanzania','TZ',null,65,0x1eb53a,0x00a3dd,'eastafrican','CAF'],
['Congo','CG',null,66,0xdc241f,0x009543,'westafrican','CAF'],
['Madagascar','MG',null,65,0xffffff,0x007e3a,'eastafrican','CAF'],
['Guinea-Bissau','GW',null,66,0xce1126,0xfcd116,'lusophone','CAF'],
['Sierra Leone','SL',null,64,0x1eb53a,0x0072c6,'anglo','CAF'],
['Namibia','NA',null,64,0xd21034,0x003580,'southernafrican','CAF'],
['Mauritania','MR',null,66,0x00a95c,0xffd700,'arabic','CAF'],
['Libya','LY',null,64,0xe70013,0x239e46,'arabic','CAF'],
['Zimbabwe','ZW',null,65,0xfcd116,0x319208,'southernafrican','CAF'],
['Malawi','MW',null,62,0xce1126,0x000000,'southernafrican','CAF'],
['Comoros','KM',null,64,0x3d8e33,0xffffff,'arabic','CAF'],
['Togo','TG',null,64,0xffce00,0x006a4e,'westafrican','CAF'],
['Sudan','SD',null,63,0xd21034,0x000000,'arabic','CAF'],
['Rwanda','RW',null,62,0x00a1de,0xfad201,'eastafrican','CAF'],
['Burundi','BI',null,61,0xce1126,0x1eb53a,'eastafrican','CAF'],
['Ethiopia','ET',null,62,0x078930,0xfcdd09,'ethiopian','CAF'],
['Niger','NE',null,61,0xff7000,0x0db02b,'westafrican','CAF'],
['Liberia','LR',null,60,0x002868,0xbf0a30,'anglo','CAF'],
['Gambia','GM',null,63,0xce1126,0x3a7728,'westafrican','CAF'],
['Botswana','BW',null,60,0x75aadb,0x000000,'southernafrican','CAF'],
['Lesotho','LS',null,58,0x00209f,0x009543,'southernafrican','CAF'],
['Eswatini','SZ',null,57,0x3e5eb9,0xffd900,'southernafrican','CAF'],
['Central African Republic','CF',null,58,0x003082,0xffce00,'westafrican','CAF'],
['Chad','TD',null,57,0x002664,0xc60c30,'arabic','CAF'],
['South Sudan','SS',null,55,0x078930,0x0f47af,'eastafrican','CAF'],
['Mauritius','MU',null,55,0xea2839,0x1a206d,'eastafrican','CAF'],
['Djibouti','DJ',null,52,0x6ab2e7,0x12ad2b,'arabic','CAF'],
['São Tomé and Príncipe','ST',null,53,0x12ad2b,0xffce00,'lusophone','CAF'],
['Seychelles','SC',null,52,0xd62828,0x007a3d,'anglo','CAF'],
['Somalia','SO',null,52,0x4189dd,0xffffff,'eastafrican','CAF'],
['Eritrea','ER',null,52,0xea0437,0x12ad2b,'ethiopian','CAF'],
/* ============ AFC (46) ============ */
['Japan','JP',null,84,0x000555,0xffffff,'japanese','AFC'],
['South Korea','KR',null,82,0xcd2e3a,0x000000,'korean','AFC'],
['Iran','IR',null,81,0xffffff,0xda0000,'persian','AFC'],
['Australia','AU',null,79,0xffb81c,0x00843d,'anglo','AFC'],
['Saudi Arabia','SA',null,76,0xffffff,0x006c35,'arabic','AFC'],
['Qatar','QA',null,75,0x8a1538,0xffffff,'arabic','AFC'],
['Iraq','IQ',null,74,0x007a3d,0xffffff,'arabic','AFC'],
['Uzbekistan','UZ',null,75,0xffffff,0x1eb53a,'centralasian','AFC'],
['United Arab Emirates','AE',null,72,0xffffff,0x00732f,'arabic','AFC'],
['Jordan','JO',null,72,0xffffff,0xce1126,'arabic','AFC'],
['Oman','OM',null,70,0xdb161b,0xffffff,'arabic','AFC'],
['Bahrain','BH',null,69,0xce1126,0xffffff,'arabic','AFC'],
['China','CN',null,72,0xde2910,0xffde00,'chinese','AFC'],
['Thailand','TH',null,68,0x2d2a4a,0xa51931,'thai','AFC'],
['Vietnam','VN',null,68,0xda251d,0xffff00,'viet','AFC'],
['Syria','SY',null,66,0xce1126,0x000000,'arabic','AFC'],
['Lebanon','LB',null,64,0xed1c24,0xffffff,'arabic','AFC'],
['Kyrgyzstan','KG',null,66,0xe8112d,0xffef00,'centralasian','AFC'],
['Palestine','PS',null,66,0xffffff,0x007a3d,'arabic','AFC'],
['Tajikistan','TJ',null,65,0xcc0000,0x006600,'centralasian','AFC'],
['North Korea','KP',null,65,0xed1c27,0xffffff,'korean','AFC'],
['India','IN',null,64,0x0093dd,0xff9933,'southasian','AFC'],
['Turkmenistan','TM',null,60,0x00843d,0xffffff,'centralasian','AFC'],
['Kuwait','KW',null,63,0x007a3d,0xffffff,'arabic','AFC'],
['Indonesia','ID',null,66,0xce1126,0xffffff,'malay','AFC'],
['Malaysia','MY',null,63,0xffcc00,0x000000,'malay','AFC'],
['Philippines','PH',null,62,0x0038a8,0xce1126,'malay','AFC'],
['Hong Kong','HK',null,60,0xde2910,0xffffff,'chinese','AFC'],
['Yemen','YE',null,58,0xce1126,0xffffff,'arabic','AFC'],
['Afghanistan','AF',null,58,0xd32011,0x000000,'persian','AFC'],
['Myanmar','MM',null,57,0xfecb00,0x34b233,'thai','AFC'],
['Singapore','SG',null,58,0xed2939,0xffffff,'malay','AFC'],
['Chinese Taipei','TW',null,57,0x000095,0xfe0000,'chinese','AFC'],
['Bangladesh','BD',null,54,0x006a4e,0xf42a41,'southasian','AFC'],
['Nepal','NP',null,54,0xdc143c,0x003893,'southasian','AFC'],
['Cambodia','KH',null,54,0x032ea1,0xe00025,'thai','AFC'],
['Maldives','MV',null,53,0xd21034,0x007e3a,'southasian','AFC'],
['Laos','LA',null,52,0xce1126,0x002868,'thai','AFC'],
['Mongolia','MN',null,52,0xc4272f,0x015197,'chinese','AFC'],
['Bhutan','BT',null,50,0xffd520,0xff4e12,'southasian','AFC'],
['Macau','MO',null,50,0x00785e,0xfbd116,'chinese','AFC'],
['Timor-Leste','TL',null,50,0xdc241f,0x000000,'lusophone','AFC'],
['Brunei','BN',null,50,0xf7e017,0x000000,'malay','AFC'],
['Sri Lanka','LK',null,52,0x8d153a,0xeb7400,'southasian','AFC'],
['Pakistan','PK',null,54,0x01411c,0xffffff,'southasian','AFC'],
['Guam','GU',null,48,0x00297b,0xc62139,'pacific','AFC'],
/* ============ OFC (11) ============ */
['New Zealand','NZ',null,72,0xffffff,0x000000,'anglo','OFC'],
['New Caledonia','NC',null,58,0x9e9e9e,0xed4135,'french','OFC'],
['Tahiti','PF',null,57,0xde2010,0xffffff,'pacific','OFC'],
['Solomon Islands','SB',null,57,0xf4d316,0x0051ba,'pacific','OFC'],
['Fiji','FJ',null,56,0xffffff,0x68bfe5,'pacific','OFC'],
['Papua New Guinea','PG',null,55,0xce1126,0x000000,'pacific','OFC'],
['Vanuatu','VU',null,55,0xfdce12,0x009543,'pacific','OFC'],
['Samoa','WS',null,52,0x002b7f,0xce1126,'pacific','OFC'],
['Tonga','TO',null,51,0xc10000,0xffffff,'pacific','OFC'],
['Cook Islands','CK',null,50,0x00843d,0xffffff,'pacific','OFC'],
['American Samoa','AS',null,48,0x00295d,0xbd1021,'pacific','OFC'],
];

/* ---- deterministic RNG per country ---- */
function hashStr(s){ let h = 2166136261; for (let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function mulberry32(seed){ return function(){ seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const SQUAD_ROLES = ['GK','RB','CB','CB','LB','CM','CM','CAM','RW','ST','LW',   // starters (4-3-3)
                     'GK','CB','LB','CM','RW','ST','CB'];                       // bench

function buildCountry(row, idx){
  const [name, iso, flagOverride, rating, kit1, kit2, pool, confed] = row;
  const flag = flagOverride || (iso ? isoFlag(iso) : '⚽');
  const code3 = name.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase();
  return { id: idx, name, flag, rating, kit1, kit2, pool, confed, code3, iso };
}

function generateSquad(country){
  const rng = mulberry32(hashStr(country.name + '#squad'));
  const pool = NAME_POOLS[country.pool] || NAME_POOLS.anglo;
  const used = new Set();
  const squad = [];
  for (let i = 0; i < SQUAD_ROLES.length; i++){
    let first, last, full, guard = 0;
    do {
      first = pool.f[Math.floor(rng() * pool.f.length)];
      last  = pool.l[Math.floor(rng() * pool.l.length)];
      full = first + ' ' + last;
    } while (used.has(full) && ++guard < 30);
    used.add(full);
    const role = SQUAD_ROLES[i];
    const variance = Math.floor(rng() * 9) - 4;              // -4..+4
    const starBoost = (role === 'ST' || role === 'CAM') && rng() > 0.6 ? 3 : 0;
    const ovr = Math.max(45, Math.min(99, country.rating + variance + starBoost));
    squad.push({
      name: full,
      role,
      number: i === 0 ? 1 : (i === 11 ? 13 : (i < 11 ? i + 1 : i + 3)),
      ovr,
      pace:  Math.max(40, Math.min(99, ovr + Math.floor(rng() * 13) - 6)),
      skill: Math.max(40, Math.min(99, ovr + Math.floor(rng() * 13) - 6)),
      starter: i < 11,
    });
  }
  return squad;
}

const COUNTRIES = RAW_COUNTRIES.map(buildCountry).sort((a, b) =>
  b.rating - a.rating || a.name.localeCompare(b.name)
).map((c, i) => (c.id = i, c));

const CONFEDS = ['ALL','UEFA','CONMEBOL','CONCACAF','CAF','AFC','OFC'];
