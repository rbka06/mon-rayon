const $=id=>document.getElementById(id), esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])), norm=s=>s.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''), uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8), money=n=>Number(n).toLocaleString('fr-FR',{style:'currency',currency:'EUR'}), today=()=>new Date().toLocaleDateString('sv-SE');
let db={foods:[],prices:[],stores:[],store:'',basket:[]};try{db={...db,...JSON.parse(localStorage.getItem('monrayon-v1')||'{}')}}catch(e){}let page='home',filter='',scanPhoto='',scanRows=[];const save=()=>{try{localStorage.setItem('monrayon-v1',JSON.stringify(db));return true}catch(e){alert('Stockage saturé : exportez vos données et réduisez les photos.');return false}}, food=id=>db.foods.find(f=>f.id===id), unit=p=>p.unit==='g'||p.unit==='kg'?'kg':p.unit==='ml'||p.unit==='l'?'L':'pièce', packrate=p=>p.price/(p.packs||1), modeRate=p=>food(p.food)?.mode==='pack'?packrate(p):rate(p), rate=p=>p.price/(p.qty/(p.unit==='g'||p.unit==='ml'?1000:1)), ratestr=p=>food(p.food)?.mode==='pack'?money(packrate(p))+'/boîte':money(rate(p))+'/'+unit(p), records=id=>db.prices.filter(p=>p.food===id), latest=id=>{let m=new Map();records(id).sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id)).forEach(p=>{let k=[p.store,norm(p.brand),p.qty/(p.packs||1),p.unit,p.basis].join('|');if(!m.has(k))m.set(k,p)});return [...m.values()]}, best=id=>{let ps=latest(id);return (food(id)?.mode==='pack'||new Set(ps.map(p=>unit(p)+'|'+p.basis)).size===1)?ps.sort((a,b)=>modeRate(a)-modeRate(b))[0]:null}, thumb=f=>f.photo?`<img class="thumb" src="${esc(f.photo)}" alt="">`:`<span class="thumb">${({Fruits:'🍎',Légumes:'🥕',Féculents:'🌾',Conserves:'🥫',Frais:'🥛',Viandes:'🍗',Boissons:'🧃','Gâteaux et biscuits':'🍪',Glaces:'🍦',Shampoings:'🧴','Produits ménagers':'🧽','Hygiène et beauté':'🧼'})[f.category]||'🛒'}</span>`;
function toast(s){$('toast').textContent=s;$('toast').style.display='block';setTimeout(()=>$('toast').style.display='none',2500)}function modal(html){$('modalBody').innerHTML=html;if(!$('modal').open)$('modal').showModal()}function go(p){page=p;filter='';render();window.scrollTo(0,0)}function changeStore(){modal(`<h2>Mon supermarché</h2><p class="muted">Précisez aussi la ville ou le quartier pour distinguer les magasins.</p><div class="stack">${db.stores.map((s,i)=>`<div class="row"><button class="secondary spacer" onclick="selectStore(${i})">${esc(s)}</button><button class="text danger" onclick="deleteStore(${i})">Supprimer</button></div>`).join('')}</div><form onsubmit="event.preventDefault();addStore(this.elements.name.value)"><label>Nouveau magasin</label><input name="name" required placeholder="Nom et ville du magasin"><button>Enregistrer</button></form>`)}function deleteStore(i){let s=db.stores[i];if(!confirm('Supprimer '+s+' et tous ses relevés de prix ? Les aliments seront conservés.'))return;db.stores=db.stores.filter(x=>x!==s);db.prices=db.prices.filter(p=>p.store!==s);if(db.store===s)db.store='';save();render();changeStore()}function selectStore(i){db.store=db.stores[i];save();$('modal').close();render()}function addStore(s){s=s.trim();if(!s)return;if(!db.stores.includes(s))db.stores.push(s);db.store=s;save();$('modal').close();render()}
function foodCard(f){let b=best(f.id);return `<article class="card food" onclick="detail('${f.id}')" tabindex="0" onkeydown="if(event.key==='Enter')detail('${f.id}')">${thumb(f)}<div class="spacer"><b>${esc(f.name)}</b><br><small>${esc(f.category)} · ${records(f.id).length} relevé(s)</small></div><div class="price">${b?ratestr(b):'—'}</div></article>`}function empty(s){return `<div class="empty">${s}</div>`}function render(){ document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.page===page));let html='';if(page==='home'){html=`<div class="eyebrow">Votre carnet de courses</div><h1>Le bon prix, à votre façon.</h1><p class="muted">Retrouvez les prix que vous avez réellement observés.</p><section class="hero"><div><div class="eyebrow">Au supermarché ?</div><h2 style="margin:8px 0">Un prix à garder ?</h2><p>Photographiez une étiquette ou votre ticket de caisse pour enrichir votre bibliothèque.</p></div><button onclick="go('scan')">＋ Nouveau relevé</button></section><div class="grid"><div class="card"><small>Ma bibliothèque</small><h2 style="margin:5px 0">${db.foods.length} aliments</h2></div><div class="card"><small>Mes observations</small><h2 style="margin:5px 0">${db.prices.length} prix</h2></div><div class="card"><small>Mes magasins</small><h2 style="margin:5px 0">${db.stores.length} magasins</h2></div></div><div class="row"><h2>Mes aliments récents</h2><button class="text" onclick="go('library')">Tout voir →</button></div><div class="stack">${db.foods.slice(-5).reverse().map(foodCard).join('')||empty('Votre bibliothèque est vide. Ajoutez votre premier aliment !')}</div>`}if(page==='library'){html=`<div class="eyebrow">Votre sélection personnelle</div><h1>Mes aliments</h1><div class="row"><p class="muted">Les produits que vous aimez acheter.</p><button onclick="editFood()">＋ Aliment</button></div><input class="search" placeholder="Rechercher un aliment…" value="${esc(filter)}" oninput="filter=this.value;listFoods()"><div class="stack" id="foodList"></div>`}if(page==='scan'){html=`<div class="eyebrow">Nouveau relevé</div><h1>Ajouter un prix</h1><p class="muted">Magasin actuel : <b>${esc(db.store||'non sélectionné')}</b> · <button class="text" onclick="changeStore()">Modifier</button></p><div class="stack"><button class="choice" onclick="startScan('receipt')"><b>▤ Scanner un ticket</b><small>Lire plusieurs lignes de votre ticket de caisse.</small></button><button class="choice" onclick="startScan('label')"><b>◎ Photographier un produit</b><small>Lire son étiquette et conserver une photo.</small></button><button class="choice" onclick="addPrice()"><b>＋ Saisir manuellement</b><small>Enregistrer un prix, un poids et une marque.</small></button></div><p class="muted"><small>Les photos sont traitées dans votre navigateur. Vérifiez toujours les résultats de la lecture automatique.</small></p>`}if(page==='compare'){html=`<div class="eyebrow">Vos prix observés</div><h1>Où acheter moins cher ?</h1><p class="muted">Comparaison des derniers relevés par aliment, unité et base de poids.</p><div class="stack">${db.foods.filter(f=>records(f.id).length).map(foodCard).join('')||empty('Ajoutez des prix pour commencer à comparer.')}</div><h2>Ma liste de courses</h2><div class="stack">${db.foods.map(f=>`<div class="card row"><label style="margin:0"><input class="check" type="checkbox" ${db.basket.includes(f.id)?'checked':''} onchange="toggleBasket('${f.id}',this.checked)"> ${esc(f.name)}</label></div>`).join('')||empty('Ajoutez des aliments à votre bibliothèque.')}</div><div id="basketResult"></div>`}if(page==='profile'){html=`<h1>Mes réglages</h1><div class="stack"><div class="card"><h2 style="margin:0">Mes magasins</h2><p>${db.stores.map(esc).join(' · ')||'Aucun magasin'}</p><button onclick="changeStore()">Gérer mes magasins</button></div><div class="card"><h2 style="margin:0">Mes données</h2><p>Vos données restent dans ce navigateur. Exportez régulièrement une sauvegarde.</p><button onclick="exportData()">Exporter JSON</button> <button class="secondary" onclick="$('importFile').click()">Importer</button><input id="importFile" type="file" accept="application/json" hidden onchange="importData(this.files[0])"></div><div class="card"><h2 style="margin:0">Installer Mon Rayon</h2><p>Sur iPhone : ouvrez le site hébergé en HTTPS dans Safari, puis Partager → Sur l'écran d'accueil.</p><small>Version locale · aucun compte, aucune recherche de prix sur Internet.</small></div></div>`}$('main').innerHTML=html;if(page==='library')listFoods();if(page==='compare')basketResult()}
function listFoods(){$('foodList').innerHTML=db.foods.filter(f=>norm(f.name+' '+f.category).includes(norm(filter))).map(foodCard).join('')||empty('Aucun aliment trouvé.')}
async function photoFile(file){if(!file)return '';let url=URL.createObjectURL(file);try{let im=new Image();im.src=url;await im.decode();let c=document.createElement('canvas'),s=Math.min(1,640/Math.max(im.width,im.height));c.width=im.width*s;c.height=im.height*s;c.getContext('2d').drawImage(im,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.72)}finally{URL.revokeObjectURL(url)}}
const cats=['Autres','Fruits','Légumes','Féculents','Conserves','Frais','Viandes','Poissons','Boissons','Épicerie','Surgelés','Gâteaux et biscuits','Glaces','Chocolats et confiseries','Hygiène et beauté','Shampoings','Produits ménagers','Entretien du linge','Papier et maison'];function editFood(id){let f=food(id)||{};modal(`<h2>${id?'Modifier':'Nouvel aliment'}</h2><form onsubmit="saveFood(event,'${id||''}')"><label>Type d'aliment (indépendant de la marque)</label><input name="name" required value="${esc(f.name)}" placeholder="Thon au naturel"><label>Catégorie</label><select name="category">${cats.map(c=>`<option ${c===f.category?'selected':''}>${c}</option>`).join('')}</select><label>Photo personnelle (facultative)</label><input name="photo" type="file" accept="image/*"><button>Enregistrer</button></form>`)}async function saveFood(e,id){e.preventDefault();let x=e.target.elements,n=x.name.value.trim();if(!n)return;if(db.foods.some(f=>f.id!==id&&norm(f.name)===norm(n))){toast('Cet aliment existe déjà.');return}let f=food(id)||{id:uid(),photo:''};f.name=n;f.category=x.category.value;try{if(x.photo.files[0])f.photo=await photoFile(x.photo.files[0])}catch(e){toast('Photo non lisible.');return}if(!id)db.foods.push(f);save();$('modal').close();render();toast('Aliment enregistré')}
function setMode(id,mode){food(id).mode=mode;save();render();detail(id)}function detail(id){let f=food(id),rs=latest(id);let groups={};rs.forEach(p=>(groups[f.mode==='pack'?'Par boîte / paquet':unit(p)+'|'+p.basis]??=[]).push(p));modal(`<div class="row">${thumb(f)}<div class="spacer"><h2>${esc(f.name)}</h2><small>${esc(f.category)}</small></div><button class="text" onclick="editFood('${id}')">Modifier</button></div><button onclick="addPrice('${id}')">＋ Ajouter un prix</button><h2>Comparaison</h2><div class="row"><button class="${f.mode!=='pack'?'':'secondary'}" onclick="setMode('${id}','weight')">Au kg / L</button><button class="${f.mode==='pack'?'':'secondary'}" onclick="setMode('${id}','pack')">Par boîte / paquet</button></div>${f.mode==='pack'?'<p class="muted">Vérifiez que les formats sont similaires.</p>':''}${Object.entries(groups).map(([k,ps])=>`<small>${esc(k.replace('|',' · '))}</small><div class="stack">${ps.sort((a,b)=>modeRate(a)-modeRate(b)).map((p,i)=>`<div class="card"><div class="row"><b>${esc(p.store)}</b><span class="price">${ratestr(p)}</span></div><small>${esc(p.brand||'Marque non renseignée')} · ${p.qty} ${p.unit} · ${p.packs||1} article(s) · ${money(p.price)} · ${money(packrate(p))}/boîte · ${money(rate(p))}/${unit(p)} · ${esc(p.date)}</small>${i===0?'<br><span class="tag">Meilleur prix relevé</span>':''}</div>`).join('')}</div>`).join('')||empty('Pas encore de relevé.')}<h2>Historique</h2>${records(id).sort((a,b)=>b.date.localeCompare(a.date)).map(p=>`<div class="row history"><span>${esc(p.date)} · ${esc(p.store)} · ${money(p.price)} · ${ratestr(p)}</span><button class="text" onclick="editPrice('${p.id}')">✎</button><button class="text danger" onclick="deletePrice('${p.id}')">×</button></div>`).join('')}<button class="text danger" onclick="deleteFood('${id}')">Supprimer cet aliment</button>`)}
function deletePrice(id){if(!confirm('Supprimer ce relevé ?'))return;let p=db.prices.find(x=>x.id===id);db.prices=db.prices.filter(x=>x.id!==id);save();render();detail(p.food)}function deleteFood(id){if(!confirm('Supprimer cet aliment et tous ses prix ?'))return;db.foods=db.foods.filter(f=>f.id!==id);db.prices=db.prices.filter(p=>p.food!==id);db.basket=db.basket.filter(x=>x!==id);save();$('modal').close();render()}
function addPrice(id='',pref={},editing=''){let p=pref;modal(`<h2>${editing?'Modifier le relevé':'Nouveau prix'}</h2><form onsubmit="savePrice(event,'${editing}')"><label>Nom du produit (type, sans marque)</label><input name="newname" required list="foodNames" value="${esc(food(id)?.name||p.name||'')}" placeholder="Ex. Biscuits Pim’s" oninput="let f=db.foods.find(f=>norm(f.name)===norm(this.value));if(f)this.form.elements.category.value=f.category"><datalist id="foodNames">${db.foods.map(f=>`<option value="${esc(f.name)}">`).join('')}</datalist><label>Catégorie</label><select name="category">${cats.map(c=>`<option ${c===food(id)?.category?'selected':''}>${c}</option>`).join('')}</select><label>Marque / variante</label><input name="brand" value="${esc(p.brand||'')}" placeholder="Ex. Petit Navire"><label>Supermarché</label><input name="store" required list="stores" value="${esc(p.store||db.store)}" placeholder="Nom et ville"><datalist id="stores">${db.stores.map(s=>`<option value="${esc(s)}">`).join('')}</datalist><div class="two"><div><label>Prix total payé (€)</label><input name="price" required type="number" min="0" step="0.01" value="${esc(p.price??'')}"></div><div><label>Quantité totale</label><input name="qty" required type="number" min="0.001" step="any" value="${esc(p.qty??'')}"></div></div><div class="two"><div><label>Unité</label><select name="unit">${['g','kg','ml','l','pièce'].map(u=>`<option ${u===(p.unit||'g')?'selected':''}>${u}</option>`).join('')}</select></div><div><label>Base de quantité</label><select name="basis">${['Net','Égoutté'].map(b=>`<option ${b===p.basis?'selected':''}>${b}</option>`).join('')}</select></div></div><label>Nombre de boîtes / paquets / articles achetés</label><input name="packs" type="number" min="1" step="1" required value="${esc(p.packs||1)}"><label>Comparer cet aliment par défaut</label><select name="mode"><option value="weight" ${food(id)?.mode!=='pack'?'selected':''}>Au kg / litre / unité</option><option value="pack" ${food(id)?.mode==='pack'?'selected':''}>Par boîte / paquet / article</option></select><label>Date du relevé</label><input name="date" type="date" required value="${esc(p.date||today())}"><label>Photo du produit (facultative)</label><input name="photo" type="file" accept="image/*">${scanPhoto?'<img class="photo-preview" src="'+esc(scanPhoto)+'">':''}<button>Enregistrer le prix</button></form>`)}
function editPrice(id){let p=db.prices.find(x=>x.id===id);addPrice(p.food,p,id)}async function savePrice(e,editing){e.preventDefault();let x=e.target.elements,id='new',n=x.newname.value.trim(),p={id:editing||uid(),food:id,brand:x.brand.value.trim(),store:x.store.value.trim(),price:Number(x.price.value),qty:Number(x.qty.value),packs:Number(x.packs.value),unit:x.unit.value,basis:x.basis.value,date:x.date.value};if(!p.store||p.qty<=0||p.price<0||!Number.isFinite(rate(p))){toast('Vérifiez les données.');return}if(id==='new'){if(!n){toast('Indiquez le nom de l’aliment.');return}let f=db.foods.find(f=>norm(f.name)===norm(n));if(!f){f={id:uid(),name:n,category:x.category.value,photo:''};db.foods.push(f)}p.food=f.id}let f=food(p.food);f.mode=x.mode.value;try{if(x.photo.files[0])f.photo=await photoFile(x.photo.files[0]);else if(scanPhoto&&!f.photo)f.photo=scanPhoto}catch(e){toast('Photo non lisible.');return}if(!db.stores.includes(p.store))db.stores.push(p.store);db.store=p.store;if(editing)db.prices=db.prices.map(z=>z.id===editing?p:z);else db.prices.push(p);scanPhoto='';save();$('modal').close();render();toast('Prix enregistré · '+ratestr(p));if(scanRows.length)nextScan()}
function toggleBasket(id,on){db.basket=on?[...new Set([...db.basket,id])]:db.basket.filter(x=>x!==id);save();basketResult()}function basketResult(){let el=$('basketResult');if(!el)return;if(!db.basket.length){el.innerHTML='';return;}let fs=db.basket.map(food).filter(Boolean);let bases=fs.map(f=>{let ps=latest(f.id);return ps.length?unit(ps[0])+'|'+ps[0].basis:null});let rows=db.stores.map(s=>{let total=0,count=0;fs.forEach((f,i)=>{let ps=latest(f.id).filter(p=>p.store===s&&(f.mode==='pack'||unit(p)+'|'+p.basis===bases[i]));if(ps.length){count++;total+=Math.min(...ps.map(modeRate))}});return {s,total,count}}).sort((a,b)=>b.count-a.count||a.total-b.total);el.innerHTML=`<h2>Panier de référence</h2><p class="muted">Estimation pour 1 kg, 1 L, 1 pièce ou 1 boîte selon le mode de comparaison de chaque aliment (même base de quantité par aliment). Ce n'est pas le total exact en caisse. Les paniers incomplets ne sont pas directement comparables.</p>${rows.map(r=>`<div class="card row"><div><b>${esc(r.s)}</b><br><small>${r.count}/${fs.length} aliments disponibles dans vos relevés</small></div><strong>${r.count?money(r.total):'—'}</strong></div>`).join('')}`}
function exportData(){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(db,null,2)],{type:'application/json'}));a.download='mon-rayon-sauvegarde.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}async function importData(file){if(!file)return;try{let v=JSON.parse(await file.text());if(!['foods','prices','stores','basket'].every(k=>Array.isArray(v[k]))||!v.foods.every(f=>typeof f.id==='string'&&/^[a-z0-9]+$/.test(f.id)&&typeof f.name==='string'&&typeof f.category==='string'&&(!f.photo||/^data:image\/(jpeg|png|webp);base64,/.test(f.photo)))||!v.prices.every(p=>v.foods.some(f=>f.id===p.food)&&/^[a-z0-9]+$/.test(p.id)&&typeof p.store==='string'&&typeof p.brand==='string'&&typeof p.date==='string'&&p.qty>0&&p.price>=0&&['g','kg','ml','l','pièce'].includes(p.unit))||!v.stores.every(s=>typeof s==='string'))throw Error();if(confirm('Remplacer toutes les données locales par cette sauvegarde ?')){db=v;save();render();toast('Sauvegarde importée')}}catch(e){toast('Sauvegarde invalide.')}}
let selectedScanFile = null;
let previewURL = null;

function startScan(mode) {
    scanRows = [];
    scanPhoto = '';
    selectedScanFile = null;

    if (previewURL) {
        URL.revokeObjectURL(previewURL);
        previewURL = null;
    }

    modal(`
        <h2>
            ${mode === 'receipt'
                ? 'Scanner un ticket'
                : 'Photographier un produit'}
        </h2>

        <p>Ajoutez une photo de votre ticket ou de votre produit.</p>

        <div class="stack">

            <button onclick="$('cameraFile').click()">
                Prendre une photo
            </button>

            <button class="secondary"
                    onclick="$('scanFile').click()">
                Choisir dans la galerie
            </button>

        </div>

        <input id="cameraFile"
               type="file"
               accept="image/*"
               capture="environment"
               hidden
               onchange="selectScanImage(this)">

        <input id="scanFile"
               type="file"
               accept="image/*"
               hidden
               onchange="selectScanImage(this)">

        <p id="fileName" class="muted">
            Aucune photo sélectionnée
        </p>

        <img id="imagePreview"
             class="photo-preview"
             hidden>

        <p id="progress" class="muted"></p>

        <button onclick="readScan('${mode}')">
            Analyser la photo
        </button>

        <label>Texte détecté (modifiable)</label>

        <textarea class="receipt"
                  id="ocrText"
                  placeholder="Le texte détecté apparaîtra ici.">
        </textarea>

        <button class="secondary"
                onclick="parseScan('${mode}')">
            Préparer les relevés
        </button>
    `);
}

function selectScanImage(input) {
    if (!input.files[0]) return;

    selectedScanFile = input.files[0];

    $('fileName').textContent = selectedScanFile.name;

    if (previewURL) {
        URL.revokeObjectURL(previewURL);
    }

    previewURL = URL.createObjectURL(selectedScanFile);

    let preview = $('imagePreview');

    preview.src = previewURL;
    preview.hidden = false;
}
async function readScan(mode) {
    let f = selectedScanFile;

    if (!f) {
        toast('Sélectionnez une photo.');
        return;
    }

    try {
        $('progress').textContent = 'Chargement du moteur OCR…';

        if (!window.Tesseract) {
            await new Promise((ok, no) => {
                let s = document.createElement('script');

                s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';

                s.onload = ok;
                s.onerror = no;

                document.head.appendChild(s);
            });
        }

        let result = await Tesseract.recognize(f, 'fra', {
            logger: m => {
                if ($('progress')) {
                    $('progress').textContent =
                        m.status === 'recognizing text'
                            ? 'Lecture : ' + Math.round(m.progress * 100) + ' %'
                            : 'Préparation du moteur OCR…';
                }
            }
        });

        if (!$('ocrText')) return;

        $('ocrText').value = result.data.text;

        $('progress').textContent =
            'Lecture terminée. Corrigez le texte si nécessaire.';

        if (mode === 'label') {
            scanPhoto = await photoFile(f);
        }

    } catch (e) {
        if ($('progress')) {
            $('progress').textContent =
                'Lecture impossible. Vérifiez la connexion ou saisissez le texte manuellement.';
        }
    }
}
function parseScan(mode){let t=$('ocrText').value.trim();if(!t){toast('Aucun texte à analyser.');return}let quantity=s=>{let m=s.match(/(\d+(?:[.,]\d+)?)\s*(kg|ml|cl|g|l)\b/i);return m?{qty:Number(m[1].replace(',','.'))*(m[2].toLowerCase()==='cl'?10:1),unit:m[2].toLowerCase()==='cl'?'ml':m[2].toLowerCase()}:{}}, parseNum=s=>Number(s.replace(',','.'));if(mode==='receipt'){scanRows=t.split('\n').map(l=>{let m=l.trim().match(/^(.+?)\s+(\d+[,.]\d{2})\s*(?:€|EUR)?\s*[A-Z]?$/i);return m&&!/total|tva|carte|esp[eè]ces|monnaie|rendu|remise|paiement|sous.total/i.test(m[1])?{name:m[1].trim(),price:parseNum(m[2]),...quantity(m[1])}:null}).filter(Boolean)}else{let m=t.match(/(\d+[,.]\d{2})\s*€/);scanRows=[{name:t.split('\n').find(l=>/[a-zÀ-ÿ]{3}/i.test(l))||'',price:m?parseNum(m[1]):'',...quantity(t)}]}if(!scanRows.length){toast('Aucune ligne reconnue. Vous pouvez saisir manuellement.');return}modal(`<h2>${scanRows.length} relevé(s) proposé(s)</h2><p>Confirmez les aliments, marques, poids et prix un par un. Les tickets n'indiquent pas toujours le poids.</p><div class="stack">${scanRows.map(p=>`<div class="card row"><span>${esc(p.name)}</span><b>${p.price===''?'—':money(p.price)}</b></div>`).join('')}</div><button onclick="nextScan()">Vérifier et enregistrer</button>`)}function nextScan(){let p=scanRows.shift();if(!p)return;let f=db.foods.find(f=>norm(p.name).includes(norm(f.name)));addPrice(f?.id||'',p)}
function cancelModal(){scanRows=[];scanPhoto='';$('modal').close()} $('modal').addEventListener('cancel',()=>{scanRows=[];scanPhoto='';});render();if('serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
