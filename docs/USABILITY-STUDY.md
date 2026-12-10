# Ablation: Usability Study Report

**Project 4, CS 5610 Web Development**
Northeastern University, Khoury College of Computer Sciences, Fall 2026

**Author:** Mayank Tamakuwala
**Date:** 2026-12-02

|                        |                                                                     |
| ---------------------- | ------------------------------------------------------------------- |
| Application under test | https://ablation-nerf.vercel.app/                                   |
| Repository             | https://github.com/MayankTamakuwala/Ablation                        |
| Participants           | 3                                                                   |
| Sessions conducted     | 2026-12-02, moderated think-aloud over Zoom                         |
| Method                 | 5 scored task steps per participant, plus a post-test questionnaire |

**This copy is anonymized and holds no recordings.** Participants are identified only as
P1, P2 and P3, and the session recordings are deliberately not linked here. The recordings
show the participants' faces and names, so they stay private: they were submitted directly
with the course submission, for grading only.

---

# Application scope

## Application description

Ablation is a log for machine learning experiments. It records what you changed, what it
scored, and whether the number can be reproduced.

It is built around a field that most experiment trackers treat as optional: the research
question. An experiment is created before any training happens and holds the question the
researcher is trying to answer, the dataset, a base model chosen from a catalog of 1,000
models pulled from the Hugging Face Hub, a status, and free-form notes. A run records one
actual training job against that question: its hyperparameters, what it scored, how long it
took, and whether anyone managed to reproduce it.

The application has two sections, Experiments and Runs, reachable from the header.

## Users, target audience

Four personas drive the design. They are described in full in the Project 3 design
document; summarised here with the behaviour each one tests.

| Persona               | Role                                                | What they need from the tool                                                                                                                                                                              |
| --------------------- | --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Priya Raghunathan, 25 | Second year master's student writing a thesis       | Log a finished run in under a minute. Depends most on the seed field, because her real question is whether the gap between two numbers is bigger than the gap between two seeds of the same configuration |
| Marcus Oyelaran, 26   | First year PhD inheriting a previous student's work | Writes into notes and status rather than metrics. Doing archaeology: one experiment per reconstructed thread, most marked abandoned with a sentence saying why                                            |
| Dr. Wen Chen, 44      | Associate professor running a lab of six            | Scans status across everything before one on ones. Needs to filter to running and search by dataset in under two minutes                                                                                  |
| Sam Whitfield, 22     | Senior in a first machine learning course           | Has never tracked an experiment. Needs the tool to make him write the question down before he runs anything                                                                                               |

**Recruiting criteria for this study.** Participants should have enough context to
understand what a training run is, matching Priya, Sam and Dr. Chen. Participants who have
never trained a model are still useful for the initial approach task, but their difficulty
ratings on T2 and T4 reflect unfamiliarity with the domain rather than the interface, and
that distinction is noted in the analysis.

## Data description

Stored in MongoDB across four collections.

| Collection    | Holds                                                                                                                                           | Count |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| `experiments` | Title, research question, dataset, base model, status (planned, running, concluded, abandoned), notes, timestamps. Owned by a user              | 1,040 |
| `runs`        | Experiment label, base model, learning rate, batch size, epochs, seed, accuracy, loss, duration in minutes, whether reproduced. Owned by a user | 1,100 |
| `models`      | Shared read-only catalog from the Hugging Face Hub: identifier, task, download count                                                            | 1,000 |
| `users`       | Username, display name, scrypt password hash                                                                                                    | 2     |

Experiment and run records are synthetic, generated by a seeded pseudorandom number
generator. The model catalog is real data from the Hugging Face Hub public API.

Displayed to the user: the experiment list shows title, question, dataset, base model and
status, twenty rows per page, with per-status counts above it. The run table shows every
numeric field as a sortable column with a reproduced filter.

## Main tasks, use cases

| ID  | Task                                                                 | Measurable success condition                                                                         |
| --- | -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| T0  | Initial approach, no instruction given                               | Participant states what the application is for before being told                                     |
| T1  | Find the experiments that are currently running and relate to warmup | Reaches a list of **19** results, using search plus the Running chip                                 |
| T2  | Record a new experiment before running anything                      | Record created with all four required fields, base model chosen from the picker rather than typed    |
| T3  | Correct the dataset on that experiment, then delete it               | Edit saved and visible in the list, deletion confirmed through the dialog                            |
| T4  | Find the highest accuracy run that was successfully reproduced       | Reaches the run with accuracy **0.995**, by filtering to reproduced then sorting accuracy descending |

All five success conditions were verified against the live application on 2026-12-02.

---

# Experiment

## Preparation

### Introduction, read to the participant

> Thanks for helping with this. This is a project for my web development course. It is a
> log for machine learning experiments, and I want to find out whether it makes sense to
> someone who has not seen it before.
>
> Before we start, three things.
>
> First, is it alright if I record the screen and audio for this session? The recording is
> only used for my coursework and will be shared with my instructor. I can stop recording
> at any point if you ask.
>
> Second, please think out loud. Say what you are looking at, what you expect to happen,
> and what you are confused by. Silence is the one thing that is not useful to me.
>
> Third, and this matters: I am not testing you. I am testing the interface. If something
> is confusing, that is a bug in my design and exactly what I need to hear. There are no
> wrong answers, you cannot break anything, and you can stop at any time for any reason.
>
> One last thing. Try to approach this as a researcher who runs training jobs and needs to
> keep track of them, even if that is not your day to day.

### Demographics questions

Every question carries an explicit option to decline.

1. How would you describe your experience with machine learning?
   Regularly train models / Have taken a course or built a project / Know the concepts but
   have not trained anything / None of these / Prefer not to answer
2. Have you used an experiment tracking tool before, such as Weights and Biases, MLflow,
   Neptune or TensorBoard?
   Yes regularly / Yes briefly / No / Not sure what those are / Prefer not to answer
3. How do you currently keep track of results when you run something more than once?
   Open answer / Prefer not to answer
4. How many years have you been writing code?
   Open answer / Prefer not to answer
5. Do you use any assistive technology, such as a screen reader, keyboard-only navigation,
   or browser zoom above 125 percent?
   Open answer / Prefer not to answer

Question 5 exists because Project 4 grades keyboard-only operation and an axe pass. A
participant who normally navigates by keyboard is the most valuable one in the study.

### Recording setup

- Zoom, record to the local machine, screen share from the participant's machine
- Confirm before starting: audio from both sides, participant's full browser window in
  frame, cursor visible
- Browser zoom at 100 percent, window at least 1280 wide so the layout is the desktop one
- Verbal consent captured on the recording itself, not just agreed beforehand
- Upload to YouTube as unlisted, confirm the link plays in a private window before
  submitting

**Reset between participants.** All participants sign in as the same shared `demo` account,
which is what makes T1 and T4 possible at all, since a fresh account has an empty list.
That means anything one participant creates is visible to the next. After each session,
sign in and delete any experiment the participant created, and confirm the list is back to
**1,040** before the next session starts. Skipping this makes T1's success condition wrong
for later participants.

### Task scripts, read verbatim

**T0, initial approach.** Open the application, signed out, and say nothing else.

> Here is the application. Do not click anything yet. Just tell me what you think this is,
> who you think it is for, and what you would expect to be able to do with it.

Then after they answer:

> Go ahead and sign in. The username is demo and the password is ablation2026. Tell me what
> you see.

**T1.**

> You have been running a lot of experiments and you want to check on something. Find the
> experiments that are currently in progress and have something to do with warmup.

**T2.**

> You are about to start something new. You want to find out whether a smaller batch size
> hurts accuracy on the squad_v2 dataset, and you are going to use a BERT model. Record
> that in the tool before you run anything.

**T3.**

> You just realised you got the dataset wrong on that one. It should be mmlu-stem, not
> squad_v2. Fix it. Then actually, you have changed your mind about the whole thing.
> Get rid of it.

**T4.**

> One more. Switch over to the Runs section. Out of the runs that were successfully
> reproduced, find the one with the highest accuracy.

**Moderator rules.** Do not point. Do not name the control they are looking for. If a
participant stalls for more than 60 seconds, ask "what are you looking for right now?"
rather than helping. Only intervene if they are fully blocked, and write down the
intervention, because a task that needed help is a failed task.

### Post-test questionnaire, Likert scales

Five point scale throughout. For effectiveness: 1 = not effective at all, 5 = very
effective. For ease: 1 = very difficult, 5 = very easy.

| #   | Question                                                                           |
| --- | ---------------------------------------------------------------------------------- |
| 1   | How effective was the application for T1, finding experiments by status and topic? |
| 2   | How intuitive and easy to use was the application for T1?                          |
| 3   | How effective was the application for T2, recording a new experiment?              |
| 4   | How intuitive and easy to use was the application for T2?                          |
| 5   | How effective was the application for T3, correcting and deleting an experiment?   |
| 6   | How intuitive and easy to use was the application for T3?                          |
| 7   | How effective was the application for T4, finding a specific run?                  |
| 8   | How intuitive and easy to use was the application for T4?                          |
| 9   | How effective was the application overall?                                         |
| 10  | How intuitive and easy to use was the application overall?                         |
| 11  | Any final comments or suggestions for improvement? (open)                          |

### How these scales were scored

The questionnaire was not administered live. In all three sessions the closing discussion
ran long and the scales were skipped, which is recorded as a protocol failure at the end of
this document. It was sent to all three participants afterwards as a written form, and all
three returned complete responses. Those **self-reported scores** are given for each
participant below.

Each item also carries a **moderator rating**, assigned independently from the recording
against the fixed anchors below. These were assigned before the self-reported scores were
received, so the two measures are independent. Self-reports capture what the participant
felt; moderator ratings capture what the participant did. Comparing them turned out to be
one of the more useful results in this study, and is reported in the Results summary.

| Score | Effectiveness: did the application get them to the correct result?                 | Ease: how much friction was visible?    |
| ----- | ---------------------------------------------------------------------------------- | --------------------------------------- |
| 5     | Correct result, unaided, by a direct path                                          | No hesitation                           |
| 4     | Correct result, unaided, after a detour or a false start                           | Brief hesitation, resolved without help |
| 3     | Correct result, unaided, but only after re-reading the task or self-correcting     | Visible uncertainty, resolved slowly    |
| 2     | Correct result only after the moderator named the concept or the control           | Stalled, needed a prompt to continue    |
| 1     | Correct result not reached, or reached only after being told exactly what to click | Blocked                                 |

Ratings assigned by the moderator carry an obvious bias, since the person who designed the
interface also scored it. Each rating is therefore reported next to the action or quote
that justifies it.

---

# Experiment notes

Three sessions complete, all on 2026-12-02.

## Participant 1 (P1)

**Date:** 2026-12-02
**Role in study:** first session run

### Demographics answers

| Question                    | Answer                                                                                                                                                         |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ML experience               | Has built several ML projects, no professional ML work. "Kind of familiar from those projects"                                                                 |
| Used a tracking tool before | No, never used any experiment tracker                                                                                                                          |
| How they track results now  | Informally. Sets a target threshold per project, and if a run does not reach it, starts over or iterates. No written record of configurations between attempts |
| Years coding                | 5                                                                                                                                                              |
| Assistive technology        | None                                                                                                                                                           |

This participant maps closely to the **Sam Whitfield** persona: competent, but has never
kept a structured log and currently loses configurations between attempts.

### Detailed notes

**Initial approach (T0)**

Signed-out screen read correctly with no hesitation: "I would put in my username and
password and sign in. If I don't have an account, I will create one."

After signing in he interpreted the list unprompted and got most of it right. He read the
research question field as the goal of the project: "this is the description where the
thing I said about, this is the threshold that I'm setting and this is what I want in my
project." He identified the status chips accurately without being told: "knowing which
thing that you thought about you want to do, that you are still planning to do, it's
currently running, done with it, and you don't want to do it anymore."

He did **not** confidently identify two fields. Pointing at them he said "I'm guessing this
is where you got it from, or I'm not exactly sure about this part of it. And also this
one." From the context these are the base model and dataset.

**T1, find running experiments about warmup**

- Completed: **yes, unaided**
- Path: filtered to Running first, then typed "warmup" into search. Reached the correct 19 results
- One friction point, resolved positively: "I was kinda confused with, do I need to press enter or no? But I don't need to. So that was nice." The debounced live search was a small positive surprise rather than a problem

**T2, record a new experiment**

- Completed: **no, required moderator intervention**
- He began **searching** for the answer rather than creating a record. The moderator had to
  intervene twice, eventually asking "the question asked that you record it in the tool.
  What does that question mean? What is it insinuating?"
- Only then: "Do you want me to make, like, a new experiment?"
- After the prompt he completed the form without difficulty

**T3a, correct the dataset**

- Completed: **yes, unaided**. Went straight to Edit, cleared the dataset field, typed the new value

**T3b, delete the experiment**

- Completed: **no, and this is a finding rather than a failure**
- Asked for clarification first ("entire experiment or just the dataset?"), then said he
  would delete, then immediately reconsidered: "Or, I mean, if I'm not gonna do it, I'll
  just move the status to abandoned. I think that way I can also look at it if I planned on
  doing it or not."
- He chose abandoned over delete. The confirmation dialog was therefore never exercised in
  this session

**T4, highest reproduced accuracy**

- Completed: **yes, unaided**
- Path: filtered to Reproduced, then sorted by accuracy. Reached 0.995

### Final comments

1. **Scrolling.** "I didn't really get this part of it, that I have to scroll towards here
   to get all the information that I need. I would just have it on one page so I don't have
   to scroll up and down."
2. **Status changes are too expensive.** Wants a three dot menu directly on the row to
   change status without opening the full edit form. He was explicit that status is the
   only action worth surfacing that way: "I don't think there's anything else you can do if
   you put a three dot main action kind of thing. But status is the only option."

### Post-test questionnaire results

Five point scale. Self-reported scores returned by the participant; moderator ratings
assigned independently from the recording.

| #   | Question              | Self | Mod   | Basis for the moderator rating                                                                                           |
| --- | --------------------- | ---- | ----- | ------------------------------------------------------------------------------------------------------------------------ |
| 1   | T1 effectiveness      | 5    | **5** | Filtered to Running, searched "warmup", reached the correct 19 results unaided                                           |
| 2   | T1 ease               | 4    | **4** | One hesitation over whether to press Enter, resolved by the live search and reported as a positive                       |
| 3   | T2 effectiveness      | 4    | **2** | Began searching instead of creating. Reached the form only after two moderator prompts                                   |
| 4   | T2 ease               | 3    | **2** | Stalled on interpreting "record that in the tool". Completed the form easily once prompted                               |
| 5   | T3 effectiveness      | 4    | **5** | Edit found immediately and the dataset corrected. Located delete and named it, then deliberately chose abandoned instead |
| 6   | T3 ease               | 5    | **5** | No hesitation on either step                                                                                             |
| 7   | T4 effectiveness      | 5    | **5** | Filtered to Reproduced, sorted by accuracy, reached 0.995 unaided                                                        |
| 8   | T4 ease               | 5    | **5** | No hesitation                                                                                                            |
| 9   | Overall effectiveness | 4    | **4** | Four of five steps unaided, T2 the single failure                                                                        |
| 10  | Overall ease          | 4    | **4** | Moved quickly throughout, but raised scrolling and the cost of status changes as friction                                |

Eight of his ten scores match the moderator rating exactly. The two that do not are both
T2, the task he failed.

Item 5 is the only place he scored himself **below** the moderator rating, 4 against 5. The
likely reason is that he did not want to delete at all, so the path he was offered did not
match what he wanted to do. That reading is consistent with Issue 12.

Because he chose abandoned over delete, the confirmation dialog was never exercised in this
session. Item 5 scores his ability to reach the control, not the dialog itself.

**Q12, free text.** Restated the two points he raised at the end of the session: put the
important information on one page to reduce scrolling, and add a quick menu to change
status without opening the edit form. No new issues.

## Participant 2 (P2)

**Date:** 2026-12-02
**Role in study:** second session run

### Demographics answers

| Question                    | Answer                                                                                                                                                                                                         |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ML experience               | Uses hosted inference and student credits, imports results and pushes them to a site. Practical rather than research use                                                                                       |
| Used a tracking tool before | Not a dedicated tracker                                                                                                                                                                                        |
| How they track results now  | Exports results and publishes them manually                                                                                                                                                                    |
| Years coding                | "Half a decade", slightly more than 5                                                                                                                                                                          |
| Assistive technology        | Uses Vim-style browser keybindings. Does not personally rely on assistive tech, but worked as a full stack engineer on accessibility: keyboard navigation, screen reader correctness, and accordion components |

This participant is an outlier and is reported as one. He is a former front-end engineer
with accessibility experience, so his session produced more interface critique than task
failure. He asked permission to critique before starting.

### Detailed notes

**Initial approach (T0)**

Ran long and became a structured design review. Findings, in the order he raised them:

1. **Sign in friction.** Copy-pasting demo credentials is clumsy. Suggested a guest mode
   button revealed only when a query parameter is present, so it does not clutter the
   normal sign-in screen.
2. **No URL routing.** He identified the architecture unprompted: "it's a client side
   rendered app, so any user who does back is gonna go straight to this place. Ideally you
   should be adding routes. This would be something like your /home or /experiments, and
   then you can have /runs." He also wanted deep links to survive a direct hit.
3. **Editing a concluded experiment is confusing.** Opening an experiment that had already
   run, he found he could still change the base model: "isn't this experiment already ran?
   So how can I change the model again here?" The moderator explained the status was
   planned, but the confusion is real: nothing in the form communicates that changing the
   base model on a concluded experiment is meaningless.
4. **No graphs.** "As much as I like seeing the numbers, it would be nice to have a graph I
   can scrub through to find what learning rate we used."
5. **"Search labels" is misleading.** He expected GitHub-style tagging, not a reproduced
   filter. He then described a real feature he wanted: arbitrary labels on runs so he could
   mark an accuracy spike at a given learning rate and cross-reference it against runs from
   other configurations.
6. **No skeleton loaders.** On each filter change the content shrinks and reloads. He
   suggested skeleton placeholders to smooth the transition.

He also articulated the design principle he was judging against: "the whole idea is me
being able to easily navigate what I'm looking for, rather than having all the data dumped
in front of me. If it's easier and intuitive to travel through, it's way more easy to get
very used to a specific product."

**Contamination note.** During T3 he encountered Participant 1's leftover record and was
confused by it: "I don't know why this is abandoned, this should be planned." The moderator
had to explain it was not his entry. See the protocol note at the end.

**T1, find running experiments about warmup**

- Completed: **yes, unaided**
- Path: reasoned aloud that it would be under Running, filtered, then searched "warm"

**T2, record a new experiment**

- Completed: **no, required moderator intervention**
- Same failure mode as Participant 1. He read the task as a question to answer rather than
  a record to create: "So I have to find this on your thing, on the portal? Or is it a
  question that I have to answer?"
- The moderator said "I think you need to interpret the question first", after which he
  reasoned to the right answer: "I need to record that in the tool. That basically means I
  need to record that as an experiment"
- Form completed without further difficulty. He deliberately chose planned over running,
  reasoning "this is gonna be planned, not running, because we have not concluded anything
  yet"

**T3a, correct the dataset**

- Completed: **yes, unaided**

**T3b, delete the experiment**

- Completed: **yes, unaided**, deleted immediately with no hesitation

**T4, highest reproduced accuracy**

- Completed: **yes, unaided**
- Path: filtered to Reproduced, found the sort affordance, sorted by accuracy

### Final comments

1. **Runs table is too long.** Wants the table constrained to the viewport with internal
   scrolling, or pagination that sits above the fold. "Instead of me going through this,
   the actual view would end somewhere here, so I don't have to keep coming down and coming
   up."
2. **Sort affordance is weak.** He only discovered columns were sortable by hovering and
   guessing from experience with similar apps: "this clickable thing was not super
   intuitive. When I hover over it, I understood, oh, clickable." Wants a default unsorted
   arrow shown on hover, with the arrow direction changing on click.
3. **No colour distinction between reproduced and not reproduced.** "When I do All, I don't
   know how to tell which one was reproduced and which one was not."
4. **Alignment and symmetry on the filter toggle.** The All, Reproduced and Not reproduced
   buttons have inconsistent height and width, and the spacing between them is uneven. He
   flagged this explicitly as a visual symmetry problem.

### Post-test questionnaire results

Five point scale. Self-reported scores returned by the participant; moderator ratings
assigned independently from the recording.

| #   | Question              | Self | Mod   | Basis for the moderator rating                                                                                                 |
| --- | --------------------- | ---- | ----- | ------------------------------------------------------------------------------------------------------------------------------ |
| 1   | T1 effectiveness      | 5    | **5** | Reasoned aloud that it would be under Running, filtered, searched "warm", reached the result unaided                           |
| 2   | T1 ease               | 5    | **5** | No hesitation                                                                                                                  |
| 3   | T2 effectiveness      | 4    | **2** | Read the task as a question to answer. Reached the form only after the moderator told him to interpret the question again      |
| 4   | T2 ease               | 4    | **2** | Stalled on interpretation. Form completed without difficulty afterwards, including a deliberate choice of planned over running |
| 5   | T3 effectiveness      | 5    | **5** | Both steps unaided, deleted without hesitation                                                                                 |
| 6   | T3 ease               | 4    | **4** | Lost time to Participant 1's leftover record, which is a protocol artifact rather than an interface problem                    |
| 7   | T4 effectiveness      | 5    | **5** | Filtered to Reproduced, sorted by accuracy, reached 0.995 unaided                                                              |
| 8   | T4 ease               | 4    | **3** | Found the sort only by hovering and guessing from prior experience: "this clickable thing was not super intuitive"             |
| 9   | Overall effectiveness | 4    | **4** | Four of five steps unaided                                                                                                     |
| 10  | Overall ease          | 4    | **3** | Completed every task, but raised six distinct interface problems unprompted                                                    |

Six of ten match exactly and all ten are within one point except T2, where he scored
himself two points above the moderator rating on both items.

His scores are the least representative of the three. He is a professional front-end
engineer, so items 7 and 9 reflect knowledge he brought with him rather than guidance the
interface gave him. The gap between his item 7 score of 5 and his own remark that the sort
was "not super intuitive" is the clearest single illustration of why self-reported
effectiveness alone would have missed Issue 2 entirely.

**Q12, free text.** Restated the issues he raised during the session: guest sign-in, URL
routing, graphs for run metrics, custom labels, clearer sort indicators, less scrolling,
distinct colours per status, consistent button sizing. No new issues.

## Participant 3 (P3)

**Date:** 2026-12-02
**Role in study:** third session run

### Demographics answers

| Question                    | Answer                                                                                                                 |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| ML experience               | Self-rated 8 out of 10 for classical machine learning. "Comfortable, aware of the techniques, aware of the algorithms" |
| Used a tracking tool before | No, and was not aware such tools existed. MLflow and TensorBoard had to be explained before the session could proceed  |
| How they track results now  | Entirely manual. "I make a note of it somewhere. There's nothing automating it, no tool as such"                       |
| Years coding                | 3                                                                                                                      |
| Assistive technology        | None                                                                                                                   |

She is the closest of the three to the tool's intended user: someone who runs experiments
and currently tracks them by hand. She also has the least front-end experience of the
three, so her difficulties point at the interface rather than at impatience with
interfaces.

### Detailed notes

**Initial approach (T0)**

First reaction to the signed-out screen was about authentication: "I would really wish for
OAuth2, where we can use a third party sign in so I don't have to do this username password
thingy."

After signing in she read the list correctly at the top level: "it looks like there are
some studies that were run on different hyperparameter settings." But she then questioned
the domain model itself, asking whether dropout belongs under hyperparameters or weights,
and whether the list was hyperparameter tuning or something else.

She asked for categorisation twice, unprompted: "I wish there were more, these are more
categorized on what kind of trainings or what kind of experiment these are, or even a note
would help", and later "categorize it by models, or what are we doing at, like, the gist of
it at least."

**She did not find the Runs section on her own.** The moderator had to direct her: "go all
the way up, on the navigation." She attributed it to the Zoom floating toolbar covering the
header, which is a session artifact rather than a pure product defect, but it is recorded
here because the header is thin and sits at the very top of the page. See the protocol
notes.

She also did not understand the relationship between experiments and runs until it was
explained, after which: "Oh, got it. Interesting."

**T1, find running experiments about warmup**

- Completed: **yes, with difficulty**
- She first searched for warmup without constraining to in-progress, surfacing a match that
  was not running. The moderator re-read the task, after which she filtered to Running and
  found it
- Her own summary: "I think I have to just go to running and find it. But I could have used
  this as well", pointing at search. She reached the right answer but by a less direct path

**T2, record a new experiment**

- Completed: **no, required moderator intervention**
- Identical failure to both earlier participants: "Oh, record as in, I'm supposed to find
  the experiment here, or run the experiment here?"
- Only after being told "you're supposed to record an experiment which is your hypothesis"
  did she say "New experiment. Can I create a new experiment?"
- Two further problems once inside the form:
  - She pasted the **entire task prompt** into the research question field and had to be
    told. A long paste into a bounded field is a plausible real-world behaviour, not just a
    test artifact
  - **The model picker gave her no confirmation that a model had been selected.** After
    choosing one she said "this doesn't show up here", and when asked what she expected:
    "something to highlight that it has been selected, I think. Because it's kind of
    blending in with the whole thing"
  - She was also unsure what a good title looks like: "I'm not sure if this is the
    recommended title, or the recommended format"

**T3a, correct the dataset**

- Completed: **yes, unaided**. "Edit. And could change it. That was easy."

**T3b, delete the experiment**

- Completed: **yes, unaided**. "Can I delete it? Yeah, there you go."

**T4, highest reproduced accuracy**

- Completed: **no, required moderator intervention**
- She attempted to answer by scanning the table visually: "I think Llama on this one, four
  bit, was one of the highest"
- When challenged she said plainly that she could not see a way to do it: "Not sure,
  because is there a way to, no, there's no filters as such to filter this based on, or
  loss or something"
- The moderator had to say "I mean, sorting", and then explicitly "click on accuracy
  itself"
- Her reaction on discovering it: "Oh, interesting." Followed by: "You have to somehow make
  it pop out"

### Final comments

1. **Positive on the overall impression.** "The UI looks simple and neat, and not too
   overwhelming."
2. **Categorisation.** Wants to group experiments by something other than status, by model
   or by what the experiment is trying to do.
3. **Search does not tolerate imperfect recall.** She asked how search works, and on
   learning it is plain substring matching: "you don't always remember what you're looking
   for."

### Post-test questionnaire results

Five point scale. Self-reported scores returned by the participant; moderator ratings
assigned independently from the recording.

| #   | Question              | Self | Mod   | Basis for the moderator rating                                                                                                                     |
| --- | --------------------- | ---- | ----- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | T1 effectiveness      | 4    | **4** | Reached the correct result, but first searched "warmup" without constraining to in-progress                                                        |
| 2   | T1 ease               | 3    | **3** | Opened unsure whether the task meant runs or experiments, and needed the task re-read before filtering to Running                                  |
| 3   | T2 effectiveness      | 4    | **2** | Asked whether she was meant to find the experiment or run it. Reached creation only after the moderator restated the task                          |
| 4   | T2 ease               | 3    | **1** | Two separate blockers: interpreting the task, then being unable to tell whether the base model had registered, "this doesn't show up here"         |
| 5   | T3 effectiveness      | 5    | **5** | Both steps unaided                                                                                                                                 |
| 6   | T3 ease               | 5    | **5** | "Edit. And could change it. That was easy." Deleted without hesitation                                                                             |
| 7   | T4 effectiveness      | 4    | **2** | Gave a wrong answer by scanning the table, then stated there was no way to do it. Reached 0.995 only after being told to click the accuracy column |
| 8   | T4 ease               | 2    | **1** | Blocked. Required two escalating prompts, "I mean, sorting" and then "click on accuracy itself"                                                    |
| 9   | Overall effectiveness | 4    | **3** | Three of five steps unaided. Both failures were the tasks needing a non-obvious control                                                            |
| 10  | Overall ease          | 3    | **3** | Rated the surface positively, "the UI looks simple and neat and not too overwhelming", while failing the two hardest steps                         |

Her T1 and T3 scores match the moderator rating exactly on all four items. The divergences
are T2 and T4, the two tasks she did not complete unaided.

Item 8 is the single lowest score anywhere in this study, a 2 for T4 ease. She is the only
participant whose self-report registers the sort problem at all, and she is the one who
never found the control. That is the strongest supporting evidence for Issue 2.

Item 7 shows the opposite effect on the same task: she scored effectiveness 4 for a task
she did not complete without being told what to click. Having eventually reached the right
answer appears to have been enough to count the application as effective.

Her item 2 score is not affected by the Zoom overlay. That confound applies to the Runs
navigation during T0, which is not scored here.

**Q12, free text.** Restated her session comments: the interface is simple and neat,
experiments should be categorised by model or type, the selected model should be
highlighted, sorting should be more noticeable, and third party sign-in and more flexible
search would help. No new issues.

---

# Results summary

Three participants, five scored steps. "Unaided" means the participant completed the step
without the moderator naming a control or re-reading the task.

| Task                                     | P1             | P2             | P3                    | Unaided    |
| ---------------------------------------- | -------------- | -------------- | --------------------- | ---------- |
| T1 find running experiments about warmup | Pass           | Pass           | Pass, with difficulty | **3 of 3** |
| T2 record a new experiment               | Fail, prompted | Fail, prompted | Fail, prompted        | **0 of 3** |
| T3a correct the dataset                  | Pass           | Pass           | Pass                  | **3 of 3** |
| T3b delete the experiment                | Chose abandon  | Pass           | Pass                  | **2 of 3** |
| T4 highest reproduced accuracy           | Pass           | Pass           | Fail, prompted        | **2 of 3** |

## Post-test questionnaire results

All three participants returned complete responses. Scores are five point: for
effectiveness 1 is not effective at all and 5 is very effective, for ease 1 is very
difficult and 5 is very easy.

The moderator ratings in the last two columns were assigned from the recordings before the
self-reported scores arrived, so the two measures are independent.

| #   | Question              | P1  | P2  | P3  | Self mean | Mod mean | Gap       |
| --- | --------------------- | --- | --- | --- | --------- | -------- | --------- |
| 1   | T1 effectiveness      | 5   | 5   | 4   | **4.67**  | 4.67     | 0.00      |
| 2   | T1 ease               | 4   | 5   | 3   | **4.00**  | 4.00     | 0.00      |
| 3   | T2 effectiveness      | 4   | 4   | 4   | **4.00**  | 2.00     | **+2.00** |
| 4   | T2 ease               | 3   | 4   | 3   | **3.33**  | 1.67     | **+1.67** |
| 5   | T3 effectiveness      | 4   | 5   | 5   | **4.67**  | 5.00     | -0.33     |
| 6   | T3 ease               | 5   | 4   | 5   | **4.67**  | 4.67     | 0.00      |
| 7   | T4 effectiveness      | 5   | 5   | 4   | **4.67**  | 4.00     | +0.67     |
| 8   | T4 ease               | 5   | 4   | 2   | **3.67**  | 3.00     | +0.67     |
| 9   | Overall effectiveness | 4   | 4   | 4   | **4.00**  | 3.67     | +0.33     |
| 10  | Overall ease          | 4   | 4   | 3   | **3.67**  | 3.33     | +0.33     |

Taken on their own the self-reported scores look healthy. Nothing averages below 3.33,
overall effectiveness is a unanimous 4, and the lowest single score in the entire set is a 2. Read on its own, this table says the application works.

The task results say otherwise, and the comparison explains why.

## Principal findings

**T2 failed three times out of three.** Every participant read "record this in the tool"
and reached for search instead of creation. None recovered without the moderator
intervening. Three independent participants made the same wrong first move, so this is a
property of the interface rather than of the sample. The New experiment button exists and
is styled as the primary action, but it competes with a list of 1,040 rows, and nothing in
the list indicates where records get added.

**T4 passed twice, but how it passed matters.** P2 found the sort only by hovering and
guessing from prior experience with similar products: "this clickable thing was not super
intuitive." P3, the participant with the least front-end exposure, did not find it at
all and tried to answer by eye. So one of three discovered the control from the interface
itself. The other two either brought the knowledge with them or failed.

## Self-reported scores agree with observation everywhere except the task that failed

The two measures match exactly on 18 of 30 ratings and fall within one point on 24 of 30.
On T1 they are identical for all three participants on both items. On T3 ease they are
identical. Participants are, in general, accurate about their own experience with this
interface.

Every divergence of two points or more falls on one of two places:

| Participant | Item             | Self | Mod |
| ----------- | ---------------- | ---- | --- |
| P1          | T2 effectiveness | 4    | 2   |
| P2          | T2 effectiveness | 4    | 2   |
| P2          | T2 ease          | 4    | 2   |
| P3          | T2 effectiveness | 4    | 2   |
| P3          | T2 ease          | 3    | 1   |
| P3          | T4 effectiveness | 4    | 2   |

Five of the six are T2. All three participants failed T2 and needed the moderator to
intervene, and all three then rated the application 4 out of 5 at supporting it, a
unanimous score matched nowhere else in the table.

The likely explanation is the ordinary one: once a participant is unstuck, the form itself
is genuinely easy, and that is the part they remember. The moderator's opening reassurance
that the interface and not the participant was under test does not undo the instinct to
read a moment of confusion as one's own lapse rather than a design fault.

**The consequence for this product is practical.** The most serious defect found in this
study is invisible to self-report. A feedback form, an app store rating or a satisfaction
survey would have returned a 4 on T2 and nothing would have been fixed. It surfaced only
because someone watched three people try the task and counted what they did. That is a
direct argument for the priority assigned to Issue 1, and a reason to repeat moderated
observation rather than substitute a survey for it.

P3's T4 ease score of 2, the lowest in the study, is the counter-example that confirms
the pattern. She is the one participant who never found the sort at all, and hers is the
one self-reported score that registers the problem.

## What worked

T1 and T3a passed for everyone. Both are tasks where the control needed is visible at the
moment it is needed: the status chips and the search box sit above the list, and Edit sits
on the row being edited. The two failures are both tasks where the necessary control is
either competing for attention (T2) or has no resting-state affordance at all (T4). The
pattern is consistent: the interface works where the control sits next to the data it acts
on, and fails where it does not.

## Sign-in came up unprompted in two of three sessions

P2 asked for a guest mode button behind a query parameter. P3 asked for OAuth. The
specific proposals differ, but both participants' first reaction to the product was that
getting in was more work than it should be.

---

# Prioritized list of issues and corresponding changes

Replication count across the three participants is given for each issue, since that is what
separates a real defect from one person's preference.

**Implementation status.** This section was written before the Project 4 iteration and
updated after it. Each issue records what was actually built under "Was it implemented?
How?", with links to the tracking issue and the pull request that carried it.

| Priority | Issues | Addressed |
| -------- | ------ | --------- |
| Must     | 3      | 3         |
| Should   | 6      | 6         |
| Could    | 6      | 6         |
| Would    | 1      | 1         |

Every issue in the list was addressed, the Would included. Issue 16, a chart of run
metrics, was written up here as the natural headline feature for a later iteration; it
was built in this one instead.

Two of the answers are narrower than the issue asked for, and are marked as such where
they appear. Issue 11 got the visible guidance the issue offered as an alternative rather
than tolerant matching, so a misspelling still returns nothing. Issue 7 got filtering by
dataset, not the free-form labels that were its longer term half.

The Project 3 code froze at `3482adf` on 2026-11-15 and the Project 4 work starts at
`33cbad4`, so everything this iteration changed is listed by:

```
git log --oneline 33cbad4~1..main
```

## Issue 1: "Recording" an experiment is not discoverable

**Raised by:** all three, as a task failure
**Issue:** Every participant interpreted "record this in the tool" as a lookup and began
typing into search. None found the New experiment button unaided. The button exists and is
the visually primary control, but it sits above 1,040 rows and loses the competition for
attention.
**Why self-report would have missed it:** all three participants rated the application 4
out of 5 for this task after failing it. The defect is only visible through observation.
**Change:** Make creation the obvious path when intent is not a lookup. In increasing cost:
move the button adjacent to the search field so the two read as a pair, add an empty-state
call to action when a search returns nothing ("No experiments match. Create one?"), and
reconsider the label, since "New experiment" may not read as "write down what I am about to
do."
**Priority:** **Must**
**Was it implemented? How?** Yes, issue [#6], merged in PR [#37]. New experiment now sits in the same group as the search box, so the two wrap together instead of drifting onto separate rows, and the empty state offers creation directly. That covers the exact dead end the study found: a search returning nothing now presents the action the participant was actually reaching for.

## Issue 2: Sortable columns have no resting-state affordance

**Raised by:** P3 as a task failure, P2 as explicit criticism
**Issue:** Nothing indicates the runs table is sortable until a column is hovered. P3 never
discovered it and tried to answer T4 by scanning: "there's no filters as such to filter
this." P2 found it only by importing expectations from other products. Her instruction was
direct: "you have to somehow make it pop out."
**Change:** Show a neutral unsorted indicator on every sortable header at rest, and switch
it to a direction arrow once a sort is applied. Sorting is also the only route to the
answer T4 asks for, so this failure is not cosmetic.
**Priority:** **Must**
**Was it implemented? How?** Yes, issue [#7], merged in PR [#37]. A `SortIndicator` draws a neutral double arrow on every sortable header at rest in `--ink-muted` (5.75:1), and one arrowhead switches to `--accent` once a sort is applied. The affordance no longer depends on hover, which is what P3 never discovered.

## Issue 3: The model picker does not confirm a selection

**Raised by:** P3
**Issue:** After choosing a model from the catalog, P3 could not tell it had worked: "this
doesn't show up here", and "something to highlight that it has been selected, because it's
kind of blending in with the whole thing." The base model is a required field, so silent
feedback on it blocks the form's most distinctive interaction.
**Change:** Give the field a visibly distinct selected state: the chosen identifier
rendered as a filled token or with a confirmation affordance, clearly different from
placeholder text.
**Priority:** **Must**
**Was it implemented? How?** Yes, issue [#8], merged in PR [#37]. The chosen model renders as a bordered token in the accent colour under a Selected label, replacing the muted caption text that P3 said was "blending in with the whole thing". An always-present `aria-live` region announces both choosing and clearing.

## Issue 4: No URL routing, the browser back button leaves the application

**Raised by:** P2, diagnosed from behaviour alone
**Issue:** The client has no router. Both sections live at `/`, so back exits the app and
nothing can be linked or bookmarked.
**Change:** Add client-side routing with real paths for the two sections, and ideally for a
single experiment. Also removes the "no deep links" caveat in the README.
**Priority:** **Should**. No participant failed a task because of it, which is why it sits
below the three above, but it is the most structural item on the list.
**Was it implemented? How?** Yes, issue [#17], merged in PR [#38]. React Router, with `/experiments` and `/runs` as real routes. Back and forward move between sections instead of leaving the application, either section can be bookmarked, and signing in lands on the path originally requested rather than redirecting to a default.

## Issue 5: Changing status requires opening the full edit form

**Raised by:** P1
**Issue:** Status is the field users change most and the most expensive to reach. P1 was
specific that status is the only action worth surfacing on the row.
**Change:** Inline status control on each row that updates without opening the form.
**Priority:** **Should**
**Was it implemented? How?** Yes, issue [#18], merged in PR [#43]. Status is a native select on each row, so it changes without opening the edit form and works from the keyboard and a screen reader without a custom control. The update is optimistic, the filter chip counts move with it, and a server rejection rolls the row back and shows the error.

## Issue 6: Lists are longer than the viewport, pagination sits below the fold

**Raised by:** P1 and P2 independently
**Issue:** The user scrolls to the bottom to page, then back to the top to read, on every
page change.
**Change:** Constrain list height to the viewport with internal scrolling, or repeat the
pagination control above the list. P2 suggested a windowed list.
**Priority:** **Should**
**Was it implemented? How?** Yes, issue [#19], merged in PR [#46]. The pagination bar is now rendered above the list as well as below it, in both sections. Constraining the list to the viewport with an internal scroll was the other option in the issue and was rejected: the runs table already scrolls sideways inside its own region, and nesting a second scroll area inside the first is worse than the problem. Each bar is its own navigation landmark and names which end of the list it belongs to, so a screen reader does not meet "Pagination" twice.

## Issue 7: No way to group experiments except by status

**Raised by:** P3 twice, P2 as a request for labels
**Issue:** Status is the only axis. P3 wanted to group by model or by what the experiment
is trying to do; P2 wanted free-form labels to cross-reference runs across configurations.
**Change:** Short term, allow filtering by base model or dataset. Longer term, free-form
labels. Also rename the "Search labels" placeholder on the runs page, which set P2's
expectation of tagging in the first place.
**Priority:** **Should**
**Was it implemented? How?** Yes, issue [#21], merged in PR [#46]. The experiment list has a dataset select beside the status chips, and the chip counts respect it. The vocabulary is built with a `distinct` over the account's own records rather than hardcoded, so it names only datasets that are actually reachable and shrinks as the records do. Base model was the other axis offered in the issue and is the wrong control for it: the catalog holds 1,000 identifiers, so a select over them would be a worse search box. Free-form labels, the longer term half of the issue, are still not built. The runs search placeholder that set the expectation of tagging now reads "Search experiment or base model", which is what it actually does.

## Issue 8: Alignment and spacing on the runs filter toggle

**Raised by:** P2
**Issue:** The All, Reproduced and Not reproduced buttons differ in height and width with
uneven gaps.
**Change:** Normalise sizes and spacing across the toggle group.
**Priority:** **Should**. Project 4 awards 10 points for "everything properly aligned and
spaced", flagged by a participant with professional front-end experience.
**Was it implemented? How?** Yes, issue [#11], merged in PR [#37]. Measuring first showed the problem was wider than reported: the chips were uniform at 36px but mismatched against 40.5px search and buttons, and the two filter groups had drifted into separate components at 29.5px and 36px. A shared `--control-height` of 44px and one `.chip` definition in `controls.module.css` now serve both groups, so they cannot drift apart again.

## Issue 9: Reproduced and not reproduced are not distinguishable at a glance

**Raised by:** P2
**Issue:** In the unfiltered runs view there is no visual cue which rows were reproduced.
**Change:** Add a visual treatment to the reproduced state. **Constraint:** the current
design deliberately spells status out in text rather than relying on hue, so that it
survives colour blindness and forced-colours mode. The fix must add colour alongside the
text, never replace the text with colour.
**Priority:** **Should**
**Was it implemented? How?** Yes, issue [#20], merged in PR [#43]. Reproduced rows carry an outlined badge in a green measuring 9.28:1 and not reproduced stays quiet muted text, with the word spelled out in both cases, so colour reinforces the label rather than replacing it. The border uses `currentColor` so the badge survives forced-colours mode. The column also moved from last to second: it sat in a table wider than its scroll region and was clipped by 171px at every viewport width, so it could not be seen at all without scrolling sideways.

## Issue 10: Getting into the product is more work than it should be

**Raised by:** P2 and P3, both as their first reaction
**Issue:** Demo credentials must be copied by hand. P2 proposed a guest mode button behind
a query parameter; P3 asked for OAuth sign-in.
**Change:** A one-click demo sign-in is the cheap version and addresses both. Third party
auth is a much larger change.
**Priority:** **Could**
**Was it implemented? How?** Yes, issue [#28], merged in PR [#46]. The sign in screen already carried a panel showing the demo credentials as text to copy; that panel is now a button that signs in directly, with the credentials kept below it for anyone signing in on a second device. Nothing was added to the form itself, so the screen is no more cluttered than it was. The request posts straight through rather than filling the fields first, which avoids leaving a password in component state. Third party sign in stays out of scope.

## Issue 11: Search does not tolerate imperfect recall

**Raised by:** P3
**Issue:** Search is case-insensitive substring matching across title, question and
dataset. It has no typo tolerance and no stemming, so a user who half-remembers a name gets
nothing. P3: "you don't always remember what you're looking for."
**Change:** Tolerant matching, or visible guidance about which fields are searched so a
failed search is interpretable.
**Priority:** **Could**
**Was it implemented? How?** Partly, issue [#29], merged in PR [#46]. The issue offered two routes, tolerant matching or visible guidance, and this is the guidance. Matching is still a plain case-insensitive substring, so a misspelling still returns nothing. What changed is that an empty result now names what was searched, which fields were searched and that the rule is substring matching, and repeats which filters are narrowing the view. The result reads as "no record contains that string" rather than as silence. Real typo tolerance needs a text index or a trigram comparison on the server and is a different piece of work from the one the empty state needed.

## Issue 12: Users prefer abandoning to deleting

**Raised by:** P1
**Issue:** P1 declined to delete and chose abandoned, reasoning it preserves the record of
what was planned. Not a defect. It confirms the status model is doing real work and matches
the Marcus Oyelaran persona exactly: "abandoned with a note is a finding, and a deleted row
is not."
**Change:** Offer abandon alongside delete at the point of removal, so the non-destructive
option is presented rather than recalled. Folds into Issue 5.
**Priority:** **Could**
**Was it implemented? How?** Yes, with issue [#18] in PR [#43], as planned. The delete confirmation now offers Abandon instead beside Delete, with a line explaining that abandoning keeps the experiment and its runs and marks it as no longer pursued. The non-destructive option is presented at the moment of the decision rather than left to be recalled, which is what P1 did unaided.

## Issue 13: No guidance on what a good title or question looks like

**Raised by:** P3
**Issue:** P3 pasted the entire task prompt into the research question field, and asked
whether there was a recommended title format. Title is capped at 120 characters and
question at 500, but nothing in the form communicates expectations before the user commits.
**Change:** Placeholder examples in both fields, and a visible character count as the limit
is approached.
**Priority:** **Could**
**Was it implemented? How?** Yes, issue [#30], merged in PR [#46]. The title and the research question each carry a one line rule above the field and an example in the placeholder. The rule is in described-by text rather than in the placeholder on purpose: placeholder text disappears at the first keystroke, which is exactly when the guidance is wanted, and it is not reliably announced. A character count appears as the limit comes into reach, at 40 characters left on the title and 80 on the question, rather than sitting on screen from the start where it would read as a target to fill. The count element is mounted empty up front, because a live region that appears at the same moment as its content is not reliably announced.

## Issue 14: Editing a concluded experiment offers meaningless changes

**Raised by:** P2
**Issue:** An experiment that has already run still allows the base model to be changed.
"Isn't this experiment already ran? So how can I change the model again here?"
**Change:** Disable or warn on fields that cannot sensibly change once status is concluded.
**Priority:** **Could**
**Was it implemented? How?** Yes, issue [#31], merged in PR [#46], after resolving the open question the issue recorded. The decision is to warn rather than lock. P2's question was about meaning rather than permission, and disabling the field would answer it by making a concluded record impossible to correct, which matters because a record can be concluded and still have the wrong model typed into it. Opening a concluded experiment now shows a note above the dataset and model fields saying that changing them edits the record of what already ran, and suggesting a separate experiment if the run used a different model. The fields stay editable. The decision and the reasoning are recorded in the repository README, as the issue asked.

## Issue 15: No loading state on filter changes

**Raised by:** P2
**Issue:** Content shrinks and re-expands on each filter change instead of holding shape.
**Change:** Skeleton placeholders that preserve layout while the request is in flight.
**Priority:** **Could**
**Was it implemented? How?** Yes, issue [#32], merged in PR [#46]. A skeleton of placeholder blocks the height of the rows they replace stands in while a request is in flight and nothing is on screen yet, so the page holds the shape it is about to be instead of collapsing to a one line "Loading..." and reopening. Where rows are already on screen they stay there through the next request and only the contents change, with `aria-busy` on the list and the table saying so. The blocks themselves are `aria-hidden`, since announcing eight empty boxes would be worse than silence, and the sweep animation is dropped under `prefers-reduced-motion` while the heights stay.

## Issue 16: No visualisation of run metrics

**Raised by:** P2
**Issue:** Wanted to scrub a graph of learning rate against accuracy and loss rather than
read a table.
**Change:** A chart view on the runs section.
**Priority:** **Would**. Largest item here and the natural headline feature for a future
iteration.
**Was it implemented? How?** Yes, issue [#33], merged in PR [#49]. The runs section now has two views with their own URLs: `/runs` is the table and `/runs/chart` plots mean accuracy and mean loss against learning rate. The search box and the reproduced filter scope both, so switching views keeps the slice you were looking at, and the chart summarises every matching run rather than the twenty on the current page.

Scrubbing is a native `<input type="range">` rather than a custom widget. It gives arrow keys, Home, End, Page Up and Page Down, pointer drag and touch for free, and it announces itself: its `aria-valuetext` reads `Learning rate 1e-4, 94 runs, mean accuracy 0.775, mean loss 0.534` rather than `4 of 7`. Moving it moves the crosshair in both panels, bolds the learning rate on the axis, updates the readout under the chart and marks the matching row in the table. The pointer does the same thing through a hit area covering both panels, so the reader aims near a learning rate rather than at a four pixel dot.

The accessibility risk this issue flagged was a canvas chart, so the drawing is inline SVG and is `aria-hidden`: everything in it is also in the caption above the plot, which states the headline in words, in the readout below it, and in a table of every point underneath. Accuracy and loss are two panels over one shared logarithmic x axis rather than one plot with two y axes, because the point at which two unrelated scales are aligned is arbitrary and invents a relationship the data does not contain. Each line carries a band of one standard deviation either side of the mean.

Four chart states were audited with axe-core, including after scrubbing, filtered, and with nothing to plot: no violations in any of them.

---

# Changes beyond the study

Two pieces of Project 4 work are not in the list above, because no participant raised them.
They are recorded here so the iteration is not read as only what the sessions produced.

## A run had no actual link to an experiment

Found while reviewing the data model rather than in a session. A run named its experiment
with a free text label, and nothing connected that string to the experiments collection:
there was no `experimentId` anywhere in the codebase. Typing a name that did not exist
created an orphan run silently, renaming an experiment detached every run on it, and an
experiment never showed its runs, so even a correct label bought nothing.

The demo data hid this, because the seed script copies real experiment titles. Of the 1,102
runs in the account, the only two that a person had actually typed were both orphans, and
one of them was named `usability-typo`.

A run now references an experiment by id, chosen through an autocomplete over the user's own
experiments, and the server stamps the experiment's title onto the run so the two cannot
disagree. Renaming relabels the runs, and deleting cascades, with the dialog stating how
many runs will go first and offering Abandon instead beside it. Merged in PR [#43].

The third problem is only half addressed. The runs API accepts an `experimentId` filter, so
listing one experiment's runs is now possible, but no screen offers that navigation yet. An
experiment still does not show its runs in the interface.

## Accessibility beyond what the sessions covered

No participant used assistive technology, so the sessions could not surface keyboard or
screen reader defects. These were audited separately against the Project 4 rubric: a
keyboard-only pass over every screen, and axe-core and Lighthouse runs across five
application states. Merged as issues [#9] and [#10] in PR [#38]. The results are in the
repository README rather than repeated here.

# Protocol notes and limitations

Recorded honestly, because they affect how the results above should be read.

1. **The questionnaire was not administered during the sessions.** All three closing
   discussions ran long and the scales were skipped. The ten questions were sent to all
   three participants afterwards as a written form and all three returned complete
   responses, so the self-reported scores are real but were given from memory, between one
   and several hours after the session rather than immediately after it. Recall effects are
   a plausible contributor to the T2 gap reported above and cannot be separated from the
   explanation offered there.

   The moderator ratings alongside them carry the opposite bias: the person who designed
   the interface also scored it. They were assigned before the self-reported scores were
   received, which keeps the two independent, but they are not blind. A second rater
   scoring the recordings without knowing the design intent would be the correct control
   and was not available here.

2. **The moderator intervened on T2 in all three sessions and on T4 in one.** These are
   recorded as failures rather than quietly passed, which is what makes Issues 1 and 2 the
   strongest findings in the study. It does mean no usable timing data exists for T2.

3. **The data was not reset between sessions.** Participant 1's created record was still
   present during Participant 2's session and caused visible confusion, with the moderator
   having to explain it was not his entry. Each participant worked on the same shared demo
   account, so each one's leftovers became the next one's noise. A per-session reset, or a
   separate account per participant, would remove this entirely and is the single easiest
   improvement to the protocol.

   Checked against the live database on 2026-12-02: the demo account holds **1,041
   experiments** against a seeded baseline of 1,040. One record remains from testing, a
   planned experiment titled "Bert Experiment" created at 22:58 local time, after all three
   sessions had finished. It should be deleted to return the demo to its baseline. The
   records created by participants during the sessions are already gone.

4. **Participant 3's session had a display confound.** The Zoom floating toolbar covered
   the page header, which is why she did not find the Runs navigation on her own. Her
   failure to locate it should not be counted as a navigation defect. It is recorded
   because the header is thin and top-aligned, so the confound and a possible real weakness
   point the same way and a future session should check it without an overlay.

5. **The sample skews technical.** All three write code, with 3 to 5 years each. Participant
   2 is a former front-end engineer who asked permission to critique before starting, so his
   session produced a design review rather than a naive first encounter, and his low failure
   rate should not be read as evidence the interface is easy. Participant 3 is the closest
   to the target persona of someone who tracks experiments manually today, and she failed
   the most tasks, which is the more informative signal.

6. **Three participants surface problems, they do not measure them.** Counts, quotes and
   ratings are reported above rather than statistics. No significance is claimed and no
   percentage is given, because a sample of three can expose most usability problems and
   cannot say how common any of them is.

[#6]: https://github.com/MayankTamakuwala/Ablation/issues/6
[#7]: https://github.com/MayankTamakuwala/Ablation/issues/7
[#8]: https://github.com/MayankTamakuwala/Ablation/issues/8
[#11]: https://github.com/MayankTamakuwala/Ablation/issues/11
[#17]: https://github.com/MayankTamakuwala/Ablation/issues/17
[#18]: https://github.com/MayankTamakuwala/Ablation/issues/18
[#19]: https://github.com/MayankTamakuwala/Ablation/issues/19
[#20]: https://github.com/MayankTamakuwala/Ablation/issues/20
[#21]: https://github.com/MayankTamakuwala/Ablation/issues/21
[#28]: https://github.com/MayankTamakuwala/Ablation/issues/28
[#29]: https://github.com/MayankTamakuwala/Ablation/issues/29
[#30]: https://github.com/MayankTamakuwala/Ablation/issues/30
[#31]: https://github.com/MayankTamakuwala/Ablation/issues/31
[#32]: https://github.com/MayankTamakuwala/Ablation/issues/32
[#33]: https://github.com/MayankTamakuwala/Ablation/issues/33
[#37]: https://github.com/MayankTamakuwala/Ablation/pull/37
[#38]: https://github.com/MayankTamakuwala/Ablation/pull/38
[#43]: https://github.com/MayankTamakuwala/Ablation/pull/43
[#46]: https://github.com/MayankTamakuwala/Ablation/pull/46
[#49]: https://github.com/MayankTamakuwala/Ablation/pull/49
[#9]: https://github.com/MayankTamakuwala/Ablation/issues/9
[#10]: https://github.com/MayankTamakuwala/Ablation/issues/10
