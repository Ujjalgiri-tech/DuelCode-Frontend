import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Icon } from "../../components/common/Icon";
import { Logo } from "../../components/common/Logo";
import { useAuthModal } from "../../context/useAuthModal";
import { useTheme } from "../../context/ThemeContext";

const FEATURES = [
  ["terminal", "Sandboxed code execution", "Run and judge real code in C, C++, Java, Python 3, and JavaScript through a backend-managed Judge0 workflow."],
  ["book", "Curated problem bank", "Practice across modules with difficulty levels, samples, hidden tests, constraints, and starter code."],
  ["target", "Adaptive recommendations", "Get your next problem suggested from your history, strengths, and topics needing improvement."],
  ["chart", "Real progress tracking", "Solved counts, accuracy, submission history, execution time, memory, and per-problem results."],
  ["swords", "Contests & challenges", "Schedule contests, register, solve contest problems, climb the leaderboard, and send 1v1 invitations."],
  ["braces", "Professional workspace", "Monaco-powered editing, per-language starter code, custom input, and clear verdicts."],
];

const LANGUAGES = ["C", "C++", "Java", "Python 3", "JavaScript"];
const VERDICTS = ["Accepted", "Wrong Answer", "Compilation Error", "Runtime Error", "Time Limit Exceeded", "Memory Limit Exceeded"];

const STEPS = [
  "Create your account with email + password or Google.",
  "Browse the question bank or accept a recommended problem.",
  "Pick a supported language, write your solution, run custom tests.",
  "Submit; every visible and hidden test is judged; track your verdict, time, and memory.",
];

function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  return (
    <button className="icon-btn" aria-label="Toggle color theme" onClick={toggleTheme}>
      <Icon name={theme === "dark" ? "sun" : "moon"} />
    </button>
  );
}

function CodePreview() {
  return (
    <div className="code-preview">
      <div className="window-bar">
        <span className="dots"><i /><i /><i /></span>
        <span>two_sum.py</span>
        <em>Ready</em>
      </div>
      <div className="preview-main">
        <aside aria-hidden="true">
          <Icon name="code" size={18} />
          <Icon name="search" size={18} />
          <Icon name="book" size={18} />
        </aside>
        <pre>
          <code>
            <b>1</b> <i>def</i> <u>two_sum</u>(nums, target):{"\n"}
            <b>2</b> seen = {"{}"}{"\n"}
            <b>3</b> <i>for</i> i, value <i>in</i> <u>enumerate</u>(nums):{"\n"}
            <b>4</b> diff = target - value{"\n"}
            <b>5</b> <i>if</i> diff <i>in</i> seen:{"\n"}
            <b>6</b> <i>return</i> [seen[diff], i]{"\n"}
            <b>7</b> seen[value] = i
          </code>
        </pre>
      </div>
      <div className="test-pass">
        <span><Icon name="check" size={15} /></span>
        <div>
          <strong>Example test passed</strong>
          <small>1 / 1 sample · output matches</small>
        </div>
        <em>Accepted</em>
      </div>
    </div>
  );
}

function SectionTitle({ kicker, title, text }) {
  return (
    <div className="section-title">
      <div className="eyebrow">{kicker}</div>
      <h2>{title}</h2>
      <p>{text}</p>
    </div>
  );
}

export default function LandingPage() {
  const navigate = useNavigate();
  const { openLogin, openRegister } = useAuthModal();
  const [open, setOpen] = useState(false);

  return (
    <div>
      <header className="site-header">
        <div className="container nav">
          <Link className="brand" to="/" id="home" aria-label="DuelCode home"><Logo /></Link>
          <nav className={open ? "open" : ""} aria-label="Main">
            <a href="#features" onClick={() => setOpen(false)}>Features</a>
            <a href="#how" onClick={() => setOpen(false)}>How it works</a>
            <a href="#languages" onClick={() => setOpen(false)}>Languages</a>
            <a href="#challenges" onClick={() => setOpen(false)}>Challenges</a>
          </nav>
          <div className="nav-actions">
            <ThemeToggle />
            <button className="btn ghost" onClick={openLogin}>Login</button>
            <button className="btn primary" onClick={openRegister}>Register</button>
            <button className="menu" onClick={() => setOpen(!open)} aria-label="Open navigation" aria-expanded={open}>
              <Icon name={open ? "x" : "menu"} />
            </button>
          </div>
        </div>
      </header>

      <main>
        <section id="home" className="hero">
          <div className="container hero-grid">
            <div className="hero-copy">
              <div className="eyebrow"><Icon name="sparkle" size={15} /> Competitive programming, sharpened</div>
              <h1>Challenge your limits.<br /><span>Master your code.</span></h1>
              <p>
                DuelCode turns practice into a focused path forward — curated problems, real sandboxed
                execution, honest verdicts, and contests against other developers.
              </p>
              <div className="hero-actions">
                <button className="btn primary" onClick={openRegister}>
                  Start practicing <Icon name="arrow" size={16} />
                </button>
                <button className="btn secondary" onClick={() => navigate("/questions")}>
                  Browse problems <Icon name="book" size={16} />
                </button>
              </div>
            </div>
            <CodePreview />
          </div>
        </section>

        <section className="trust" aria-label="Platform principles">
          <div className="container">
            <span>Sandboxed execution</span>
            <span>Real verdicts</span>
            <span>No invented data</span>
            <span>Fair competition</span>
          </div>
        </section>

        <section id="features" className="section">
          <div className="container">
            <SectionTitle
              kicker="Built for measurable growth"
              title="Everything you need to become a stronger developer"
              text="A focused workspace that connects practice, execution, contests, and insight."
            />
            <div className="feature-grid">
              {FEATURES.map(([icon, title, text]) => (
                <article className="feature" key={title}>
                  <span><Icon name={icon} /></span>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="how" className="section muted">
          <div className="container how">
            <div>
              <div className="eyebrow">How DuelCode works</div>
              <h2>From first problem to proven progress.</h2>
              <p>Clear workflow, honest results, and a recommendation for what to tackle next.</p>
              <button className="btn primary" onClick={openRegister}>Create your account <Icon name="arrow" size={16} /></button>
            </div>
            <div className="steps">
              {STEPS.map((x, i) => (
                <div className="step" key={x}><span>0{i + 1}</span><p>{x}</p></div>
              ))}
            </div>
          </div>
        </section>

        <section id="languages" className="section">
          <div className="container">
            <SectionTitle
              kicker="Supported languages"
              title="Write in the language you already use"
              text="Language availability is read from the backend's Judge0 instance; problems can restrict which languages apply."
            />
            <div className="module-links">
              {LANGUAGES.map((x, i) => (
                <button onClick={() => navigate("/questions")} key={x}>
                  <span>{String(i + 1).padStart(2, "0")}</span>
                  {x}
                  <Icon name="chevron" size={16} />
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="section muted">
          <div className="container">
            <SectionTitle
              kicker="Verdicts"
              title="Every result, clearly reported"
              text="Only verdicts the backend actually returns are shown."
            />
            <div className="module-links">
              {VERDICTS.map((x, i) => (
                <button key={x} onClick={() => navigate("/questions")}>
                  <span>{String(i + 1).padStart(2, "0")}</span>
                  {x}
                  <Icon name="chevron" size={16} />
                </button>
              ))}
            </div>
          </div>
        </section>

        <section id="challenges" className="section competition">
          <div className="container competition-grid">
            <div>
              <div className="eyebrow"><Icon name="swords" size={15} /> Contests & challenges</div>
              <h2>Pressure reveals progress.</h2>
              <p>Enter scheduled contests, solve shared problem sets under a clock, climb the leaderboard, or send a 1v1 challenge invitation.</p>
              <ul>
                <li><Icon name="check" /> Shared problems, independent editors</li>
                <li><Icon name="check" /> Real leaderboard scoring</li>
                <li><Icon name="check" /> Invitations to other developers</li>
              </ul>
              <button className="btn primary" onClick={() => navigate("/challenges")}>See challenges <Icon name="arrow" size={16} /></button>
            </div>
          </div>
        </section>

        <section className="cta-section">
          <div className="container cta">
            <div>
              <span>Your next level starts here</span>
              <h2>Write better code. Build real confidence.</h2>
            </div>
            <button className="btn secondary" onClick={openRegister}>Start practicing <Icon name="arrow" size={16} /></button>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container footer-grid">
          <div>
            <Logo />
            <p>Competitive programming practice for developers who want measurable progress.</p>
          </div>
          <div>
            <strong>Platform</strong>
            <a href="#features">Features</a>
            <a href="#how">How it works</a>
            <Link to="/questions">Questions</Link>
          </div>
          <div>
            <strong>Learn</strong>
            <Link to="/leaderboard">Leaderboard</Link>
            <Link to="/solved">Solved</Link>
            <Link to="/submissions">Submissions</Link>
          </div>
          <div>
            <strong>Account</strong>
            <button type="button" onClick={openLogin}>Login</button>
            <button type="button" onClick={openRegister}>Register</button>
            <Link to="/settings">Settings</Link>
          </div>
        </div>
        <div className="container copyright">
          <span>© 2026 DuelCode. Built for focused developers.</span>
          <span>Secure by design</span>
        </div>
      </footer>
    </div>
  );
}
