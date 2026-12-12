import {api} from './api.mjs';
import ocularBank from './ocular-anatomy.json' with {type: 'json'};
import theoreticalOptometryBank from './theoretical-optometry.json' with {type: 'json'};
import ocularPhysiologyBank from './ocular-physiology.json' with {type: 'json'};
import pharmacologyBank from './pharmacology.json' with {type: 'json'};
import neuroscienceBank from './neuroscience.json' with {type: 'json'};
import siteUpdates from './site-updates.json' with {type: 'json'};

// Embedded so the subject icon ships with the Worker in a single upload.
const theoreticalOptometryIcon = '/icons/theoretical-optometry.png?v=1';

const updateStyles = `<style>
#siteUpdates {
    margin: 14px 0 18px;
    padding: 14px 16px;
    border: 1px solid var(--line);
    border-radius: 16px;
    background: var(--purple-soft);
    text-align: left;
    overflow-wrap: anywhere;
}
#siteUpdates h2 { margin: 0 0 4px; font-size: 1rem; }
#siteUpdates time { display: block; color: var(--muted); font-size: .875rem; }
#siteUpdates ul { margin: 6px 0 0; padding-inline-start: 1.3em; }
#siteUpdates li + li { margin-top: 4px; }
#siteUpdates details { margin-top: 12px; border-top: 1px solid var(--line); padding-top: 8px; }
#siteUpdates article + article, #siteUpdates summary + article { margin-top: 10px; }
</style>`;

const htmlEntities = {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'};
const escapeHtml = text => text.replace(/[&<>"']/g, character => htmlEntities[character]);
const updateDate = new Intl.DateTimeFormat('th-TH', {dateStyle: 'medium', timeZone: 'UTC'});

function renderRelease(release) {
    const timestamp = Date.parse(release.date);
    const date = Number.isFinite(timestamp)
        ? '<time datetime="' + escapeHtml(release.date) + '">' + updateDate.format(timestamp) + '</time>'
        : '';
    const changes = release.changes.map(change => '<li>' + escapeHtml(change) + '</li>').join('');
    return '<article>' + date + '<ul>' + changes + '</ul></article>';
}

function renderUpdates(updates) {
    if (!Array.isArray(updates)) return '';
    const releases = updates.flatMap(release => {
        if (!Array.isArray(release?.changes)) return [];
        const changes = release.changes.filter(change => typeof change === 'string' && change.trim());
        return changes.length ? [{date: typeof release.date === 'string' ? release.date : '', changes}] : [];
    });
    if (!releases.length) return '';

    const [latest, ...earlier] = releases;
    const history = earlier.length
        ? '<details><summary>ดูอัปเดตก่อนหน้า</summary>' + earlier.map(renderRelease).join('') + '</details>'
        : '';
    return '<section id="siteUpdates" aria-labelledby="siteUpdatesTitle">'
        + '<h2 id="siteUpdatesTitle">อัปเดตล่าสุด</h2>' + renderRelease(latest) + history + '</section>';
}

const updatesSection = renderUpdates(siteUpdates);

function questionData(bank) {
    // The quiz renderer reserves chapter for Pathology metadata.
    return JSON.stringify(bank.map(({id, q, options, answer, why, chapter, topic}) => ({id, q, options, answer, why, topic: chapter || topic})))
        .replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
}

const connectSubjectBanks = `<script>
(() => {
    if (typeof OCULAR_ANATOMY === 'undefined' || typeof openSubject !== 'function'
        || typeof showSubjects !== 'function') return;

    OCULAR_ANATOMY.questions = ${questionData(ocularBank)};
    const theoreticalOptometry = {
        id: 'theoretical-optometry',
        name: 'Theoretical Optometry',
        questions: ${questionData(theoreticalOptometryBank)},
    };
    const optometryIcon = '${theoreticalOptometryIcon}';
    const newSubjects = [
        {id: 'ocular-physiology', name: 'Ocular Physiology', questions: ${questionData(ocularPhysiologyBank)}},
        {id: 'pharmacology', name: 'Pharmacology', questions: ${questionData(pharmacologyBank)}},
        {id: 'neuroscience', name: 'Neuroscience', questions: ${questionData(neuroscienceBank)}},
    ];
    const sharedSubjects = [OCULAR_ANATOMY, ...newSubjects, theoreticalOptometry];
    const iconPaths = Object.fromEntries([...newSubjects, theoreticalOptometry].map(item => [item.id, '/icons/' + item.id + '.png?v=1']));
    const originalImportedTopic = importedTopic;
    importedTopic = question => originalImportedTopic(question) || question.topic || '';

    // Course topics and examination groups.
    const coursePlans = {"ocular physiology":[{"n":1,"title":"Ocular Development and Functional Maturation","key":"Ocular Development and Functional Maturation","exam":"Midterm","quiz":null,"lab":false},{"n":2,"title":"Functional Anatomy of Orbit and Ocular Protection","key":"Functional Anatomy of Orbit and Ocular Protection","exam":"Midterm","quiz":null,"lab":false},{"n":3,"title":"Ocular Motility and Eye Movement Control","key":"Ocular Motility and Eye Movement Control","exam":"Midterm","quiz":null,"lab":false},{"n":4,"title":"Eyelid Physiology and Ocular Surface Protection","key":"Eyelid Physiology and Ocular Surface Protection","exam":"Midterm","quiz":null,"lab":false},{"n":5,"title":"Tear Film and Lacrimal Physiology","key":"Tear Film and Lacrimal Physiology","exam":"Midterm","quiz":null,"lab":false},{"n":6,"title":"Corneal and Scleral Physiology","key":"Corneal and Scleral Physiology","exam":"Midterm","quiz":null,"lab":false},{"n":7,"title":"Ciliary Body Physiology and Aqueous Humor Dynamics and Intraocular Pressure Regulation","key":"Ciliary Body Physiology and Aqueous Humor Dynamics and Intraocular Pressure Regulation","exam":"Midterm","quiz":null,"lab":false},{"n":8,"title":"Pupillary Physiology and Autonomic Control","key":"Pupillary Physiology and Autonomic Control","exam":"Final","quiz":null,"lab":false},{"n":9,"title":"Lens Physiology and Accommodation","key":"Lens Physiology and Accommodation","exam":"Final","quiz":null,"lab":false},{"n":10,"title":"Vitreous Physiology and Ocular Homeostasis","key":"Vitreous Physiology and Ocular Homeostasis","exam":"Final","quiz":null,"lab":false},{"n":11,"title":"Retina I: Photoreceptor Physiology and Phototransduction","key":"Retina I: Photoreceptor Physiology and Phototransduction","exam":"Final","quiz":null,"lab":false},{"n":12,"title":"Retina II: Retinal Signal Processing and Visual Adaptation","key":"Retina II: Retinal Signal Processing and Visual Adaptation","exam":"Final","quiz":null,"lab":false},{"n":13,"title":"Visual Pathway Physiology","key":"Visual Pathway Physiology","exam":"Final","quiz":null,"lab":false},{"n":14,"title":"Ocular Circulation and Neural Regulation","key":"Ocular Circulation and Neural Regulation","exam":"Final","quiz":null,"lab":false},{"n":15,"title":"Integrated Ocular Physiology and Visual Function","key":"Integrated Ocular Physiology and Visual Function","exam":"Final","quiz":null,"lab":false}],"neuroscience":[{"n":1,"title":"The nervous system / Neuron excitation","key":"The nervous system / Neuron excitation","exam":"Midterm","quiz":1,"lab":false},{"n":2,"title":"Synapses","key":"Synapses","exam":"Midterm","quiz":1,"lab":false},{"n":3,"title":"Neurotransmitters","key":"Neurotransmitters","exam":"Midterm","quiz":1,"lab":false},{"n":4,"title":"Motor system, motor function","key":"Motor system, motor function","exam":"Midterm","quiz":1,"lab":false},{"n":5,"title":"Special Senses – Hearing and equilibrium / Smell and taste","key":"Special Senses – Hearing and equilibrium / Smell and taste","exam":"Final","quiz":2,"lab":false},{"n":6,"title":"Special Senses – Vision/Visual system (Highlight)","key":"Special Senses – Vision/Visual system (Highlight)","exam":"Final","quiz":2,"lab":false},{"n":7,"title":"Movement: cortex, cerebellum and basal ganglia","key":"Movement: cortex, cerebellum and basal ganglia","exam":"Final","quiz":2,"lab":false},{"n":8,"title":"Brain and behavior","key":"Brain and behavior","exam":"Final","quiz":2,"lab":false}],"pharmacology":[{"n":1,"title":"บทนำสู่วิชาเภสัชวิทยา: เภสัชจลนศาสตร์ เภสัชพลศาสตร์ / รูปแบบผลิตภัณฑ์ยาและใบสั่งยา / การคำนวณขนาดยา","key":"บทนำสู่วิชาเภสัชวิทยา: เภสัชจลนศาสตร์ เภสัชพลศาสตร์ / รูปแบบผลิตภัณฑ์ยาและใบสั่งยา / การคำนวณขนาดยา","exam":"Midterm","quiz":1,"lab":false},{"n":2,"title":"ปฏิกิริยาระหว่างยาและอาการไม่พึงประสงค์ยา / บทนำสู่ยาที่ออกฤทธิ์ต่อระบบประสาทอัตโนมัติ","key":"ปฏิกิริยาระหว่างยาและอาการไม่พึงประสงค์ยา / บทนำสู่ยาที่ออกฤทธิ์ต่อระบบประสาทอัตโนมัติ","exam":"Midterm","quiz":1,"lab":false},{"n":3,"title":"ยาขับปัสสาวะ / ยารักษาโรคหัวใจขาดเลือด / ยาที่ใช้ในโรคความดันโลหิตสูง","key":"ยาขับปัสสาวะ / ยารักษาโรคหัวใจขาดเลือด / ยาที่ใช้ในโรคความดันโลหิตสูง","exam":"Midterm","quiz":1,"lab":false},{"n":4,"title":"ยาลดไขมันในเลือด / ยาละลายลิ่มเลือดและยาต้านเกล็ดเลือด / ยารักษาโรคหัวใจล้มเหลว","key":"ยาลดไขมันในเลือด / ยาละลายลิ่มเลือดและยาต้านเกล็ดเลือด / ยารักษาโรคหัวใจล้มเหลว","exam":"Midterm","quiz":1,"lab":false},{"n":5,"title":"ยาต้านลิ่มเลือดและยาที่ใช้ในโรคหัวใจเต้นผิดปกติ / ยาที่ออกฤทธิ์ต่อระบบประสาทส่วนกลาง","key":"ยาต้านลิ่มเลือดและยาที่ใช้ในโรคหัวใจเต้นผิดปกติ / ยาที่ออกฤทธิ์ต่อระบบประสาทส่วนกลาง","exam":"Midterm","quiz":2,"lab":false},{"n":6,"title":"ยาเบาหวาน / ยาสเตียรอยด์ / ยาคุมกำเนิด","key":"ยาเบาหวาน / ยาสเตียรอยด์ / ยาคุมกำเนิด","exam":"Midterm","quiz":2,"lab":false},{"n":7,"title":"ยาที่ใช้ในโรคธัยรอยด์ / ยาที่เกี่ยวข้องกับทางเดินหายใจ","key":"ยาที่ใช้ในโรคธัยรอยด์ / ยาที่เกี่ยวข้องกับทางเดินหายใจ","exam":"Midterm","quiz":2,"lab":false},{"n":8,"title":"ยาแก้ปวด ลดไข้และยาต้านการอักเสบ / ยารักษาโรคเก๊าต์ / การใช้ยาในกลุ่มประชากรพิเศษ","key":"ยาแก้ปวด ลดไข้และยาต้านการอักเสบ / ยารักษาโรคเก๊าต์ / การใช้ยาในกลุ่มประชากรพิเศษ","exam":"Final","quiz":3,"lab":false},{"n":9,"title":"ยาที่เกี่ยวข้องกับทางเดินอาหาร / Antibacterial agents","key":"ยาที่เกี่ยวข้องกับทางเดินอาหาร / Antibacterial agents","exam":"Final","quiz":3,"lab":false},{"n":10,"title":"Antiviral drugs / ยาแก้พิษ / ยาฆ่าเชื้อและยาทำลายเชื้อ","key":"Antiviral drugs / ยาแก้พิษ / ยาฆ่าเชื้อและยาทำลายเชื้อ","exam":"Final","quiz":3,"lab":false},{"n":11,"title":"Anticancer drugs","key":"Anticancer drugs","exam":"Final","quiz":3,"lab":false},{"n":12,"title":"Antifungal, antiparasitic and antimalarial drugs","key":"Antifungal, antiparasitic and antimalarial drugs","exam":"Final","quiz":4,"lab":false},{"n":13,"title":"ยาสมุนไพร / การใช้สมุนไพรในการรักษาโรค / ยาที่ใช้รักษาโรคผิวหนัง / ผลิตภัณฑ์เสริมสร้างภูมิคุ้มกันโรค","key":"ยาสมุนไพร / การใช้สมุนไพรในการรักษาโรค / ยาที่ใช้รักษาโรคผิวหนัง / ผลิตภัณฑ์เสริมสร้างภูมิคุ้มกันโรค","exam":"Final","quiz":4,"lab":false},{"n":14,"title":"วิตามินและแร่ธาตุ","key":"วิตามินและแร่ธาตุ","exam":"Final","quiz":4,"lab":false},{"n":15,"title":"การจัดแบ่งประเภทยาตามกฎหมาย / การใช้ยาอย่างสมเหตุสมผล","key":"การจัดแบ่งประเภทยาตามกฎหมาย / การใช้ยาอย่างสมเหตุสมผล","exam":"Final","quiz":4,"lab":false}],"theoretical optometry":[{"n":1,"title":"Introduction to visual optics and propagation of light (1)","key":"Introduction to visual optics and propagation of light (1)","exam":"Midterm","quiz":null,"lab":false},{"n":2,"title":"Introduction to visual optics and propagation of light (2)","key":"Introduction to visual optics and propagation of light (2)","exam":"Midterm","quiz":null,"lab":false},{"n":3,"title":"Normal development of the eye, refractive status, incidence and distribution of refractive error","key":"Normal development of the eye, refractive status, incidence and distribution of refractive error","exam":"Midterm","quiz":null,"lab":false},{"n":4,"title":"Visual system","key":"Visual system","exam":"Midterm","quiz":null,"lab":false},{"n":5,"title":"Binocular vision","key":"Binocular vision","exam":"Midterm","quiz":null,"lab":false},{"n":6,"title":"Case History","key":"Case History","exam":"Midterm","quiz":null,"lab":false},{"n":7,"title":"Introduction to refractive status determination","key":"Introduction to refractive status determination","exam":"Midterm","quiz":null,"lab":false},{"n":8,"title":"Hyperopia","key":"Hyperopia","exam":"Final","quiz":null,"lab":false},{"n":9,"title":"Myopia","key":"Myopia","exam":"Final","quiz":null,"lab":false},{"n":10,"title":"Astigmatism","key":"Astigmatism","exam":"Final","quiz":null,"lab":false},{"n":11,"title":"Accommodation (1)","key":"Accommodation (1)","exam":"Final","quiz":null,"lab":false},{"n":12,"title":"Accommodation (2)","key":"Accommodation (2)","exam":"Final","quiz":null,"lab":false},{"n":13,"title":"Presbyopia","key":"Presbyopia","exam":"Final","quiz":null,"lab":false},{"n":14,"title":"Vergence eye movements","key":"Vergence eye movements","exam":"Final","quiz":null,"lab":false},{"n":15,"title":"Amblyopia, Anisometropia and Aniseikonia","key":"Amblyopia, Anisometropia and Aniseikonia","exam":"Final","quiz":null,"lab":false}],"ocular anatomy":[{"n":1,"title":"General Embryology","key":"General Embryology","exam":"Midterm","quiz":null,"lab":false},{"n":2,"title":"Introduction & Osteology of the Orbit","key":"Introduction & Osteology of the Orbit","exam":"Midterm","quiz":null,"lab":false},{"n":3,"title":"Extraocular Muscles (EOMs) & Orbital Fascia","key":"Extraocular Muscles (EOMs) & Orbital Fascia","exam":"Midterm","quiz":null,"lab":false},{"n":4,"title":"The Eyelids & Conjunctiva","key":"The Eyelids & Conjunctiva","exam":"Midterm","quiz":null,"lab":false},{"n":5,"title":"The Lacrimal System","key":"The Lacrimal System","exam":"Midterm","quiz":null,"lab":false},{"n":6,"title":"Cornea & Sclera","key":"Cornea & Sclera","exam":"Midterm","quiz":null,"lab":false},{"n":7,"title":"The Limbus, Anterior Chamber and Posterior Chamber","key":"The Limbus, Anterior Chamber and Posterior Chamber","exam":"Midterm","quiz":null,"lab":false},{"n":8,"title":"Uveal Tract (Iris, Ciliary Body, Choroid)","key":"Uvea","exam":"Final","quiz":null,"lab":false},{"n":9,"title":"The Lens & Vitreous Body","key":"Lens & Vitreous","exam":"Final","quiz":null,"lab":false},{"n":10,"title":"Retina I: Layers & Cells","key":"Retina","exam":"Final","quiz":null,"lab":false},{"n":11,"title":"Retina II: Topography & RPE","key":"Retina","exam":"Final","quiz":null,"lab":false},{"n":12,"title":"Ocular Blood Supply","key":"Blood Supply","exam":"Final","quiz":null,"lab":false},{"n":13,"title":"Cranial Nerves of the Orbit","key":"Cranial Nerves","exam":"Final","quiz":null,"lab":false},{"n":14,"title":"Visual Pathway (Anatomical Overview)","key":"Optic Nerve","exam":"Final","quiz":null,"lab":false}],"pathology":[{"n":1,"title":"Introduction to Pathology","key":"Introduction to Pathology","exam":"Midterm","quiz":null,"lab":true},{"n":2,"title":"Cellular adaptation, Cell injury and Cell death","key":"Cellular adaptation, Cell injury and Cell death","exam":"Midterm","quiz":null,"lab":true},{"n":3,"title":"Inflammation","key":"Inflammation","exam":"Midterm","quiz":null,"lab":true},{"n":4,"title":"Tissue Repair and Healing","key":"Tissue Repair and Healing","exam":"Midterm","quiz":null,"lab":true},{"n":5,"title":"Hemodynamic disorders, Thromboembolic Diseases and Shock","key":"Hemodynamic disorders, Thromboembolic Diseases and Shock","exam":"Midterm","quiz":null,"lab":true},{"n":6,"title":"Immunopathology","key":"Immunopathology","exam":"Midterm","quiz":null,"lab":true},{"n":7,"title":"Bacterial infection","key":"Bacterial infection","exam":"Midterm","quiz":null,"lab":true},{"n":8,"title":"Fungal infection","key":"fungal","exam":"Final","quiz":null,"lab":true},{"n":9,"title":"Viral infection","key":"viral","exam":"Final","quiz":null,"lab":true},{"n":10,"title":"Parasitic Infection","key":"parasite","exam":"Final","quiz":null,"lab":true},{"n":11,"title":"Abnormal Growth","key":"growth","exam":"Final","quiz":null,"lab":true},{"n":12,"title":"Nutritional Pathology","key":"nutrition","exam":"Final","quiz":null,"lab":true},{"n":13,"title":"Environmental Pathology","key":"environment","exam":"Final","quiz":null,"lab":true},{"n":14,"title":"Neoplasia","key":"neoplasia","exam":"Final","quiz":null,"lab":true},{"n":15,"title":"Genetic disease and Molecular Diagnosis","key":"genetic","exam":"Final","quiz":null,"lab":true}]};
    document.head.append(Object.assign(document.createElement('style'), {
        textContent: '.chapter.planned{opacity:.75;cursor:default}.chapter.planned:hover{transform:none;box-shadow:none}.exam-group{grid-column:1/-1;display:grid;gap:8px;margin:8px 0 16px}.exam-heading{font-size:1rem;margin:0;padding:10px 12px;border-radius:10px;background:#dbeafe;color:#1e40af}.exam-group.final .exam-heading{background:#fce7f3;color:#9d174d}.exam-group .chapter{border-inline-start:4px solid #60a5fa}.exam-group.final .chapter{border-inline-start-color:#f472b6}.exam-group .chapter[data-quiz="1"]{border-inline-start-color:#0d9488}.exam-group .chapter[data-quiz="2"]{border-inline-start-color:#d97706}.exam-group .chapter[data-quiz="3"]{border-inline-start-color:#7c3aed}.exam-group .chapter[data-quiz="4"]{border-inline-start-color:#db2777}.exam-meta{font-weight:600;font-size:.8rem;color:var(--muted)}.exam-actions{display:flex;flex-wrap:wrap;gap:6px}.course-back{margin-bottom:12px}',
    }));
    const originalRenderTopicSelector = renderTopicSelector;
    const makePlanned = title => {
        const row = node('div', '', 'chapter planned');
        const copy = node('span', '', 'chapter-copy');
        copy.append(node('b', title), node('small', 'ข้อสอบจะมาเร็วๆ นี้'));
        row.append(copy); return row;
    };
    function arrangePlan(box, plan, pathology) {
        const existing = new Map([...box.querySelectorAll('label.chapter')].map(label => {
            const input = label.querySelector('input');
            return [pathology ? input.dataset.chapter : input.value, label];
        }));
        const used = new Set();
        const sections = [];
        for (const exam of ['Midterm', 'Final']) {
            const rows = plan.filter(entry => entry.exam === exam);
            if (!rows.length) continue;
            const section = node('section', '', 'exam-group ' + exam.toLowerCase());
            section.append(node('h3', exam + ' · Lecture ' + rows[0].n + '–' + rows[rows.length-1].n, 'exam-heading'));
            const actions = node('div', '', 'exam-actions');
            const selectGroup = (quiz, title) => {
                const btn = node('button', title); btn.type = 'button';
                btn.onclick = () => {
                    const keys = new Set(rows.filter(r => !quiz || r.quiz === quiz).map(r => r.key));
                    for (const [key, label] of existing) label.querySelector('input').checked = keys.has(key);
                    refresh();
                };
                btn.disabled = !rows.some(r => (!quiz || r.quiz === quiz) && existing.has(r.key));
                actions.append(btn);
            };
            selectGroup(null, 'เลือกเฉพาะ ' + exam);
            for (const quiz of new Set(rows.map(r => r.quiz).filter(Boolean))) selectGroup(quiz, 'เลือก Quiz ' + quiz);
            section.append(actions);
            for (const entry of rows) {
                if (used.has(entry.key) && existing.has(entry.key)) continue;
                const label = existing.get(entry.key) || makePlanned(entry.title);
                const combined = rows.filter(r => r.key === entry.key);
                const copy = label.querySelector('.chapter-copy');
                const title = combined.map(r => r.title).join(' / ');
                copy.querySelector('b').textContent = title;
                const oldMeta = copy.querySelector('.chapter-num, .exam-meta'); if (oldMeta) oldMeta.remove();
                const numbers = combined.map(r => r.n).join('–');
                copy.prepend(node('span', 'Lecture ' + numbers + (entry.lab && pathology ? ' · Lab ' + numbers : '') + (entry.quiz ? ' · Quiz ' + entry.quiz : ''), 'exam-meta'));
                if (entry.quiz) label.dataset.quiz = String(entry.quiz);
                if (combined.length > 1 && existing.has(entry.key)) copy.append(node('small', 'คลังข้อสอบรวมทั้งสองหัวข้อ'));
                if (entry.lab && pathology && existing.has(entry.key)) copy.append(node('small', 'ยังไม่ได้แยกคลัง Lecture / Lab'));
                section.append(label); used.add(entry.key);
            }
            sections.push(section);
        }
        const extra = [...existing].filter(([key]) => !used.has(key));
        if (extra.length) { const section = node('section', '', 'exam-group'); section.append(node('h3', 'หัวข้อเพิ่มเติมจากคลังเดิม', 'exam-heading'), ...extra.map(([,label]) => label)); sections.push(section); }
        box.replaceChildren(...sections);
    }
    let pathologyArranged = false;
    renderTopicSelector = item => {
        originalRenderTopicSelector(item);
        const plan = coursePlans[normalizedName(item.name)];
        if (!plan) return;
        if (item === PATHOLOGY) {
            if (!pathologyArranged) { arrangePlan($('chapters'), plan, true); pathologyArranged = true; }
            return;
        }
        const box = $('topicChoices');
        arrangePlan(box, plan, false);
        $('topicPanel').classList.remove('hide');
        if (!topicInputs().length) {
            $('topicSummary').textContent = 'ข้อสอบจะมาเร็วๆ นี้';
            $('allTopics').disabled = true; $('noTopics').disabled = true;
        }
    };
    // Back navigation preserves the stored active round and existing question IDs.
    for (const [id, title, action] of [
        ['home', '← กลับหน้าเลือกวิชา', () => showSubjects()],
        ['quiz', '← กลับหน้าวิชา (บันทึกรอบไว้)', () => goHome()],
        ['result', '← กลับหน้าวิชา', () => goHome()],
        ['students', '← กลับหน้าเลือกวิชา', () => showSubjects()],
    ]) {
        const button = node('button', title, 'course-back'); button.type = 'button'; button.onclick = action; $(id).prepend(button);
    }

    const questionKey = question => question.q.normalize('NFC').trim().replace(/\\s+/g, ' ').toLowerCase();
    const withSharedQuestions = item => {
        const shared = sharedSubjects.find(entry => normalizedName(entry.name) === normalizedName(item.name));
        if (!shared || shared === item || !shared.questions.length) return item;
        const imported = new Set(item.questions.map(questionKey));
        const additions = shared.questions.filter(question => !imported.has(questionKey(question)));
        // Keep imported subject and question IDs for history and unfinished quizzes.
        return {...item, questions: [...item.questions, ...additions]};
    };

    const questionCount = ({questions}) => questions.length ? questions.length + ' ข้อ' : 'ข้อสอบจะมาเร็วๆ นี้';
    const originalOpenSubject = openSubject;
    openSubject = item => originalOpenSubject(withSharedQuestions(item));

    const originalShowSubjects = showSubjects;
    showSubjects = () => {
        originalShowSubjects();
        const list = $('subjectList');
        const importedSubjects = customSubjects();
        for (const shared of sharedSubjects) {
            const name = normalizedName(shared.name);
            const imported = importedSubjects.find(item => normalizedName(item.name) === name);
            if (imported) {
                const button = [...list.querySelectorAll('.subject-button')]
                    .find(entry => normalizedName(entry.querySelector('strong')?.textContent ?? '') === name);
                const count = button?.querySelector('small');
                if (count) count.textContent = questionCount(withSharedQuestions(imported));
                if (iconPaths[shared.id]) {
                    const icon = button?.querySelector('.subject-icon');
                    if (icon) { icon.onerror = () => { icon.onerror = null; icon.src = '/icons/study.png?v=1'; }; icon.src = iconPaths[shared.id]; }
                }
            } else if (iconPaths[shared.id]) {
                const button = node('button', '', 'subject-button');
                const icon = document.createElement('img');
                icon.className = 'subject-icon';
                icon.src = iconPaths[shared.id];
                icon.onerror = () => { icon.onerror = null; icon.src = '/icons/study.png?v=1'; };
                icon.alt = '';
                icon.width = 44;
                icon.height = 44;
                const copy = node('span', '', 'subject-button-copy');
                copy.append(node('strong', shared.name), node('small', questionCount(shared)));
                if (profileProgress(shared.id)?.activeRound) copy.append(node('small', 'มีรอบที่ทำค้างไว้'));
                button.append(icon, copy);
                button.onclick = () => openSubject(shared);
                list.append(button);
            }
        }
        // Keep physiology immediately after anatomy, including imported subjects.
        const findButton = name => [...list.querySelectorAll('.subject-button')]
            .find(button => normalizedName(button.querySelector('strong')?.textContent ?? '') === normalizedName(name));
        const anatomyButton = findButton('Ocular Anatomy');
        const physiologyButton = findButton('Ocular Physiology');
        if (anatomyButton && physiologyButton) anatomyButton.after(physiologyButton);
    };
    // Stay signed in and on the same page after a refresh: keep a snapshot in sessionStorage
    // (cleared when the tab closes or the user signs out) and restore it on load.
    {
        const SESSION_KEY = 'longsob-session-v1';
        let screenName = 'login';
        const originalShow = show;
        show = next => { originalShow(next); screenName = next; };
        const forgetSession = () => { try { sessionStorage.removeItem(SESSION_KEY); } catch {} };
        const saveSession = () => {
            try {
                if (!cloud || !profile) { forgetSession(); return; }
                sessionStorage.setItem(SESSION_KEY, JSON.stringify({
                    savedAt: Date.now(), profile, subjectId: subject?.id, screen: screenName,
                    cloud: {token: cloud.token, studentId: cloud.studentId, revision: cloud.revision,
                        progress: cloud.progress, dirty: cloud.dirty},
                }));
            } catch {}
        };
        window.addEventListener('pagehide', saveSession);
        window.addEventListener('beforeunload', saveSession);
        document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') saveSession(); });
        $('signOut').onclick = () => { forgetSession(); signOut(); };

        let saved = null;
        try { saved = JSON.parse(sessionStorage.getItem(SESSION_KEY)); } catch {}
        if (saved?.cloud?.token && validProfile(saved.profile) && saved.cloud.studentId === saved.profile.studentId
            && Date.now() - saved.savedAt < 20 * 60 * 60 * 1000) {
            cloud = {
                token: saved.cloud.token, studentId: saved.cloud.studentId, revision: saved.cloud.revision,
                progress: saved.cloud.progress, dirty: Boolean(saved.cloud.dirty), conflict: false, saving: null,
            };
            openProfile(saved.profile);
            if (cloud.dirty) queueCloud(cloud);
            const target = [PATHOLOGY, ...sharedSubjects, ...customSubjects()].find(item => item.id === saved.subjectId);
            if (saved.screen === 'students' && isLocalAdmin()) $('studentsNav').onclick();
            else if (target && ['home', 'quiz', 'result'].includes(saved.screen)) openSubject(target);
        } else {
            forgetSession();
        }
    }
    $('subjectsBtn').onclick = showSubjects;
})();
</script>`;

export default {
    async fetch(request, env) {
        const {pathname} = new URL(request.url);
        if (pathname.startsWith('/api/')) return api(request, env, pathname);

        const response = await env.ASSETS.fetch(request);
        if (request.method !== 'GET' || !response.ok || !(pathname === '/' || pathname === '/index.html')
            || !response.headers.get('Content-Type')?.includes('text/html')) return response;

        const rewriter = new HTMLRewriter().on('body', {
            element(body) {
                body.append(connectSubjectBanks, {html: true});
            },
        });
        if (updatesSection) {
            rewriter.on('head', {
                element(head) { head.append(updateStyles, {html: true}); },
            }).on('#subjectList', {
                element(list) { list.before(updatesSection, {html: true}); },
            });
        }
        return rewriter.transform(response);
    },
};
