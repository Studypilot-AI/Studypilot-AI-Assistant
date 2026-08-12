/* =====================================================
   STUDYPILOT AI
   Frontend Prototype
   ===================================================== */


/* ================= DATABASE ================= */

const DB_NAME = "StudyPilotDB";
const DB_VERSION = 1;

let db;

const request = indexedDB.open(DB_NAME, DB_VERSION);


request.onupgradeneeded = function (event) {

    db = event.target.result;

    if (!db.objectStoreNames.contains("subjects")) {

        const subjectStore = db.createObjectStore(
            "subjects",
            {
                keyPath: "id",
                autoIncrement: true
            }
        );

        subjectStore.createIndex(
            "name",
            "name",
            {
                unique: false
            }
        );

    }


    if (!db.objectStoreNames.contains("pdfs")) {

        const pdfStore = db.createObjectStore(
            "pdfs",
            {
                keyPath: "id",
                autoIncrement: true
            }
        );

        pdfStore.createIndex(
            "subjectId",
            "subjectId",
            {
                unique: false
            }
        );

    }

};


request.onsuccess = function (event) {

    db = event.target.result;

    loadSubjects();

};


request.onerror = function () {

    showToast(
        "Unable to open local database."
    );

};


/* ================= ELEMENTS ================= */

const subjectModal =
    document.getElementById("subjectModal");

const pdfModal =
    document.getElementById("pdfModal");

const subjectForm =
    document.getElementById("subjectForm");

const subjectGrid =
    document.getElementById("subjectGrid");

const addSubjectBtn =
    document.getElementById("addSubjectBtn");

const manageSubjectsBtn =
    document.getElementById("manageSubjectsBtn");

const closeModal =
    document.getElementById("closeModal");

const cancelModal =
    document.getElementById("cancelModal");

const closePdf =
    document.getElementById("closePdf");

const subjectPdf =
    document.getElementById("subjectPdf");

const selectedFileName =
    document.getElementById("selectedFileName");

const searchInput =
    document.getElementById("searchInput");

const mobileMenu =
    document.getElementById("mobileMenu");

const sidebar =
    document.getElementById("sidebar");


/* ================= MODAL ================= */

function openSubjectModal() {

    subjectModal.classList.add("show");

    document
        .getElementById("subjectName")
        .focus();

}


function closeSubjectModal() {

    subjectModal.classList.remove("show");

    subjectForm.reset();

    selectedFileName.textContent = "";

}


addSubjectBtn.addEventListener(
    "click",
    openSubjectModal
);


manageSubjectsBtn.addEventListener(
    "click",
    openSubjectModal
);


document
    .getElementById("newTaskBtn")
    .addEventListener(
        "click",
        openSubjectModal
    );


closeModal.addEventListener(
    "click",
    closeSubjectModal
);


cancelModal.addEventListener(
    "click",
    closeSubjectModal
);


/* Close when clicking outside */

subjectModal.addEventListener(
    "click",
    function (event) {

        if (
            event.target === subjectModal
        ) {

            closeSubjectModal();

        }

    }
);


/* ================= FILE NAME ================= */

subjectPdf.addEventListener(
    "change",
    function () {

        const file =
            this.files[0];

        if (!file) {

            selectedFileName.textContent =
                "";

            return;

        }


        if (
            file.type !==
            "application/pdf"
        ) {

            showToast(
                "Please select a PDF file."
            );

            this.value = "";

            return;

        }


        selectedFileName.textContent =
            `Selected: ${file.name}`;

    }
);


/* ================= ADD SUBJECT ================= */

subjectForm.addEventListener(
    "submit",
    async function (event) {

        event.preventDefault();


        const name =
            document
                .getElementById("subjectName")
                .value
                .trim();


        const description =
            document
                .getElementById("subjectDescription")
                .value
                .trim();


        const priority =
            document
                .getElementById("subjectPriority")
                .value;


        const color =
            document
                .getElementById("subjectColor")
                .value;


        const pdf =
            subjectPdf.files[0];


        if (!name) {

            showToast(
                "Please enter a subject name."
            );

            return;

        }


        const subject = {

            name,

            description,

            priority,

            color,

            progress: 0,

            createdAt:
                new Date().toISOString()

        };


        try {

            const subjectId =
                await addSubject(
                    subject
                );


            if (pdf) {

                await addPDF(
                    subjectId,
                    pdf
                );

            }


            closeSubjectModal();

            await loadSubjects();

            showToast(
                pdf
                    ? "Subject and PDF added successfully!"
                    : "Subject added successfully!"
            );

        }

        catch (error) {

            console.error(error);

            showToast(
                "Unable to create subject."
            );

        }

    }
);


/* ================= ADD SUBJECT DB ================= */

function addSubject(subject) {

    return new Promise(
        (resolve, reject) => {

            const transaction =
                db.transaction(
                    ["subjects"],
                    "readwrite"
                );

            const store =
                transaction.objectStore(
                    "subjects"
                );

            const request =
                store.add(subject);


            request.onsuccess =
                () => resolve(
                    request.result
                );


            request.onerror =
                () => reject(
                    request.error
                );

        }
    );

}


/* ================= LOAD SUBJECTS ================= */

async function loadSubjects() {

    if (!db) return;


    const subjects =
        await getAllSubjects();


    renderSubjects(
        subjects
    );


    updateDashboardStats(
        subjects
    );

}


/* ================= GET SUBJECTS ================= */

function getAllSubjects() {

    return new Promise(
        (resolve, reject) => {

            const transaction =
                db.transaction(
                    ["subjects"],
                    "readonly"
                );

            const store =
                transaction.objectStore(
                    "subjects"
                );

            const request =
                store.getAll();


            request.onsuccess =
                () => resolve(
                    request.result
                );


            request.onerror =
                () => reject(
                    request.error
                );

        }
    );

}


/* ================= RENDER SUBJECTS ================= */

async function renderSubjects(
    subjects
) {

    subjectGrid.innerHTML = "";


    if (!subjects.length) {

        subjectGrid.innerHTML = `

            <div class="empty-subjects">

                <div class="empty-icon">
                    📚
                </div>

                <h3>
                    No subjects yet
                </h3>

                <p>
                    Add your first subject
                    to start building your
                    study plan.
                </p>

                <button
                    class="primary-btn"
                    onclick="openSubjectModal()"
                >

                    <i data-lucide="plus"></i>

                    Add Subject

                </button>

            </div>

        `;

        lucide.createIcons();

        return;

    }


    for (
        const subject of subjects
    ) {

        const pdfs =
            await getPDFsForSubject(
                subject.id
            );


        const card =
            document.createElement(
                "div"
            );

        card.className =
            "subject-card";


        const color =
            subject.color ||
            "#f05d5e";


        card.innerHTML = `

            <div class="subject-top">

                <div
                    class="subject-icon"
                    style="
                        background:${color}18;
                        color:${color};
                    "
                >

                    <i data-lucide="book-open"></i>

                </div>


                <button
                    class="subject-menu"
                    data-delete="${subject.id}"
                    title="Delete subject"
                >

                    <i data-lucide="more-horizontal"></i>

                </button>

            </div>


            <h3>
                ${escapeHTML(subject.name)}
            </h3>


            <p>
                ${
                    escapeHTML(
                        subject.description ||
                        "No description added."
                    )
                }
            </p>


            <div class="subject-progress-info">

                <span>
                    Progress
                </span>

                <strong>
                    ${subject.progress || 0}%
                </strong>

            </div>


            <div class="subject-progress">

                <div
                    style="
                        width:${subject.progress || 0}%;
                        background:${color};
                    "
                ></div>

            </div>


            <div class="subject-actions">

                ${
                    pdfs.length
                    ?

                    `

                    <button
                        class="view-pdf"
                        data-view-pdf="${pdfs[0].id}"
                    >

                        <i data-lucide="file-text"></i>

                        PDF
                    </button>

                    `

                    :

                    `

                    <button
                        class="add-pdf"
                        data-add-pdf="${subject.id}"
                    >

                        <i data-lucide="upload"></i>

                        Add PDF
                    </button>

                    `
                }


                <button
                    class="delete-subject"
                    data-delete="${subject.id}"
                    title="Delete subject"
                >

                    <i data-lucide="trash-2"></i>

                </button>

            </div>

        `;


        subjectGrid.appendChild(
            card
        );

    }


    lucide.createIcons();


    /* View PDF */

    document
        .querySelectorAll(
            "[data-view-pdf]"
        )
        .forEach(
            button => {

                button.addEventListener(
                    "click",
                    async function () {

                        const pdfId =
                            Number(
                                this.dataset
                                    .viewPdf
                            );

                        await openPDF(
                            pdfId
                        );

                    }
                );

            }
        );


    /* Add PDF */

    document
        .querySelectorAll(
            "[data-add-pdf]"
        )
        .forEach(
            button => {

                button.addEventListener(
                    "click",
                    function () {

                        openPDFUpload(
                            Number(
                                this.dataset
                                    .addPdf
                            )
                        );

                    }
                );

            }
        );


    /* Delete */

    document
        .querySelectorAll(
            "[data-delete]"
        )
        .forEach(
            button => {

                button.addEventListener(
                    "click",
                    async function () {

                        const id =
                            Number(
                                this.dataset
                                    .delete
                            );

                        await deleteSubject(
                            id
                        );

                    }
                );

            }
        );

}


/* ================= PDF UPLOAD ================= */

function openPDFUpload(
    subjectId
) {

    const input =
        document.createElement(
            "input"
        );


    input.type = "file";

    input.accept =
        "application/pdf,.pdf";


    input.onchange =
        async function () {

            const file =
                this.files[0];


            if (!file) return;


            if (
                file.type !==
                "application/pdf"
            ) {

                showToast(
                    "Only PDF files are allowed."
                );

                return;

            }


            try {

                await addPDF(
                    subjectId,
                    file
                );


                await loadSubjects();


                showToast(
                    "PDF uploaded successfully!"
                );

            }

            catch (error) {

                console.error(error);

                showToast(
                    "Unable to upload PDF."
                );

            }

        };


    input.click();

}


/* ================= ADD PDF DB ================= */

function addPDF(
    subjectId,
    file
) {

    return new Promise(
        (resolve, reject) => {

            const transaction =
                db.transaction(
                    ["pdfs"],
                    "readwrite"
                );

            const store =
                transaction.objectStore(
                    "pdfs"
                );


            const pdf = {

                subjectId,

                name:
                    file.name,

                type:
                    file.type,

                size:
                    file.size,

                file,

                createdAt:
                    new Date()
                        .toISOString()

            };


            const request =
                store.add(pdf);


            request.onsuccess =
                () => resolve(
                    request.result
                );


            request.onerror =
                () => reject(
                    request.error
                );

        }
    );

}


/* ================= GET PDFS ================= */

function getPDFsForSubject(
    subjectId
) {

    return new Promise(
        (resolve, reject) => {

            const transaction =
                db.transaction(
                    ["pdfs"],
                    "readonly"
                );

            const store =
                transaction.objectStore(
                    "pdfs"
                );

            const index =
                store.index(
                    "subjectId"
                );

            const request =
                index.getAll(
                    subjectId
                );


            request.onsuccess =
                () => resolve(
                    request.result
                );


            request.onerror =
                () => reject(
                    request.error
                );

        }
    );

}


/* ================= OPEN PDF ================= */

async function openPDF(
    pdfId
) {

    const pdf =
        await getPDF(
            pdfId
        );


    if (!pdf) {

        showToast(
            "PDF not found."
        );

        return;

    }


    const url =
        URL.createObjectURL(
            pdf.file
        );


    document
        .getElementById("pdfTitle")
        .textContent =
        pdf.name;


    document
        .getElementById("pdfViewer")
        .src =
        url;


    pdfModal.classList.add(
        "show"
    );


    /*
       Keep URL alive while modal is open.
    */

    pdfModal.dataset.url =
        url;

}


/* ================= GET PDF ================= */

function getPDF(
    id
) {

    return new Promise(
        (resolve, reject) => {

            const transaction =
                db.transaction(
                    ["pdfs"],
                    "readonly"
                );

            const store =
                transaction.objectStore(
                    "pdfs"
                );

            const request =
                store.get(id);


            request.onsuccess =
                () => resolve(
                    request.result
                );


            request.onerror =
                () => reject(
                    request.error
                );

        }
    );

}


/* ================= CLOSE PDF ================= */

closePdf.addEventListener(
    "click",
    closePDF
);


function closePDF() {

    const url =
        pdfModal.dataset.url;


    if (url) {

        URL.revokeObjectURL(
            url
        );

    }


    document
        .getElementById(
            "pdfViewer"
        )
        .src = "";


    pdfModal.classList.remove(
        "show"
    );

}


pdfModal.addEventListener(
    "click",
    function (event) {

        if (
            event.target ===
            pdfModal
        ) {

            closePDF();

        }

    }
);


/* ================= DELETE SUBJECT ================= */

async function deleteSubject(
    subjectId
) {

    const subjects =
        await getAllSubjects();


    const subject =
        subjects.find(
            item =>
                item.id === subjectId
        );


    if (!subject) return;


    const confirmed =
        confirm(
            `Delete "${subject.name}" and its PDF files?`
        );


    if (!confirmed) return;


    const transaction =
        db.transaction(
            ["subjects", "pdfs"],
            "readwrite"
        );


    transaction
        .objectStore(
            "subjects"
        )
        .delete(subjectId);


    const pdfStore =
        transaction
            .objectStore(
                "pdfs"
            );


    const index =
        pdfStore.index(
            "subjectId"
        );


    const request =
        index.openCursor(
            subjectId
        );


    request.onsuccess =
        function (event) {

            const cursor =
                event.target.result;


            if (cursor) {

                cursor.delete();

                cursor.continue();

            }

        };


    transaction.oncomplete =
        async function () {

            await loadSubjects();

            showToast(
                "Subject deleted."
            );

        };

}


/* ================= SEARCH ================= */

searchInput.addEventListener(
    "input",
    async function () {

        const query =
            this.value
                .toLowerCase()
                .trim();


        const subjects =
            await getAllSubjects();


        const filtered =
            subjects.filter(
                subject =>
                    subject.name
                        .toLowerCase()
                        .includes(query)
            );


        renderSubjects(
            filtered
        );

    }
);


/* ================= DASHBOARD STATS ================= */

function updateDashboardStats(
    subjects
) {

    const total =
        subjects.length;


    const average =
        total
            ?

            Math.round(
                subjects.reduce(
                    (
                        sum,
                        subject
                    ) =>
                        sum +
                        (
                            subject.progress ||
                            0
                        ),
                    0
                ) / total
            )

            :

            0;


    document
        .getElementById(
            "overallProgress"
        )
        .textContent =
        `${average}%`;


    document
        .getElementById(
            "overallBar"
        )
        .style.width =
        `${average}%`;

}


/* ================= NAVIGATION ================= */

document
    .querySelectorAll(
        ".nav-item"
    )
    .forEach(
        item => {

            item.addEventListener(
                "click",
                function () {

                    document
                        .querySelectorAll(
                            ".nav-item"
                        )
                        .forEach(
                            nav =>
                                nav.classList
                                    .remove(
                                        "active"
                                    )
                        );


                    this.classList.add(
                        "active"
                    );


                    const page =
                        this.dataset.page;


                    if (
                        page !==
                        "dashboard"
                    ) {

                        showToast(
                            `${capitalize(page)} section is ready for the next development phase.`
                        );

                    }


                    sidebar.classList
                        .remove(
                            "open"
                        );

                }
            );

        }
    );


/* ================= MOBILE MENU ================= */

mobileMenu.addEventListener(
    "click",
    function () {

        sidebar.classList.toggle(
            "open"
        );

    }
);


/* ================= TOAST ================= */

let toastTimer;


function showToast(
    message
) {

    const toast =
        document.getElementById(
            "toast"
        );


    document
        .getElementById(
            "toastMessage"
        )
        .textContent =
        message;


    toast.classList.add(
        "show"
    );


    clearTimeout(
        toastTimer
    );


    toastTimer =
        setTimeout(
            function () {

                toast.classList.remove(
                    "show"
                );

            },
            3000
        );

}


/* ================= UTILITIES ================= */

function capitalize(
    text
) {

    return text.charAt(0)
        .toUpperCase() +
        text.slice(1);

}


function escapeHTML(
    text
) {

    const div =
        document.createElement(
            "div"
        );

    div.textContent =
        text;

    return div.innerHTML;

}


/* ================= INITIAL ICONS ================= */

lucide.createIcons();