import {api} from './api.mjs';
import ocularBank from './ocular-anatomy.json' with {type: 'json'};
import theoreticalOptometryBank from './theoretical-optometry.json' with {type: 'json'};

function questionData(bank) {
    // The quiz renderer reserves chapter for Pathology metadata.
    return JSON.stringify(bank.map(({id, q, options, answer, why}) => ({id, q, options, answer, why})))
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
    const sharedSubjects = [OCULAR_ANATOMY, theoreticalOptometry];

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
            } else if (shared === theoreticalOptometry) {
                const button = node('button', '', 'subject-button');
                const copy = node('span', '', 'subject-button-copy');
                copy.append(node('strong', shared.name), node('small', questionCount(shared)));
                if (profileProgress(shared.id)?.activeRound) copy.append(node('small', 'มีรอบที่ทำค้างไว้'));
                button.append(copy);
                button.onclick = () => openSubject(shared);
                list.append(button);
            }
        }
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

        return new HTMLRewriter().on('body', {
            element(body) {
                body.append(connectSubjectBanks, {html: true});
            },
        }).transform(response);
    },
};
