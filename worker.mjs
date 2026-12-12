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

    // Planned topics from the lecture files. Topics without questions yet are listed as "coming soon".
    const plannedTopics = {
        'ocular anatomy': ['Embryology', 'Osteology of the Orbit', 'Extraocular Muscles', 'Eyelid & Conjunctiva',
            'Lacrimal Apparatus', 'Cornea & Sclera', 'Limbus', 'Uvea', 'Lens & Vitreous', 'Retina',
            'Cranial Nerves', 'Optic Nerve', 'Blood Supply'],
        'ocular physiology': ['Ocular Development & Functional Maturation', 'Functional Anatomy of Orbit & Ocular Protection',
            'Eyelid Physiology', 'Cornea', 'Lens & Accommodation', 'Vitreous', 'Retina', 'Retinal Circuit',
            'Pupillary Physiology', 'Visual Pathway', 'Ocular Circulation'],
    };
    document.head.append(Object.assign(document.createElement('style'), {
        textContent: '.chapter.planned{opacity:.6;cursor:default}.chapter.planned:hover{transform:none;box-shadow:none}',
    }));
    const plannedLabel = topic => {
        const label = node('div', '', 'chapter planned');
        const copy = node('span', '', 'chapter-copy');
        copy.append(node('b', topic), node('small', 'ยังไม่มีข้อสอบ · เร็ว ๆ นี้'));
        label.append(copy);
        return label;
    };
    const originalRenderTopicSelector = renderTopicSelector;
    renderTopicSelector = item => {
        originalRenderTopicSelector(item);
        const planned = plannedTopics[normalizedName(item.name)];
        if (!planned) return;
        const box = $('topicChoices');
        const existing = new Map([...box.querySelectorAll('label.chapter')]
            .map(label => [label.querySelector('input')?.value, label]));
        const ordered = planned.map(topic => existing.get(topic) ?? plannedLabel(topic));
        for (const [topic, label] of existing) if (!planned.includes(topic)) ordered.push(label);
        box.replaceChildren(...ordered);
        $('topicPanel').classList.remove('hide');
        if (!existing.size) {
            $('topicSummary').textContent = 'หัวข้อตามไฟล์เรียน · ข้อสอบจะเพิ่มเร็ว ๆ นี้';
            $('allTopics').disabled = true;
            $('noTopics').disabled = true;
        }
    };

    const questionKey = question => question.q.normalize('NFC').trim().replace(/\\s+/g, ' ').toLowerCase();
    const withSharedQuestions = item => {
        const shared = sharedSubjects.find(entry => normalizedName(entry.name) === normalizedName(item.name));
        if (!shared || shared === item || !shared.questions.length) return item;
        const imported = new Set(item.questions.map(questionKey));
        const additions = shared.questions.filter(question => !imported.has(questionKey(question)));
        // Keep imported subject and question IDs for history and unfinished quizzes.
        return {...item, questions: [...item.questions, ...additions]};
    };

    const questionCount = ({questions}) => questions.length ? questions.length + ' ข้อ' : 'ยังไม่มีข้อสอบ';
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
