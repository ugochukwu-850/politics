# Scoring signals for "Generalist AI Task Platform" detection

MICRO_TASK_KEYWORDS = [
    "micro-task", "micro task", "microtask", "rlhf", "reinforcement learning from human feedback",
    "prompt engineering", "chatbot evaluation", "model evaluation", "preference ranking",
    "data annotation", "data labeling", "content review", "ai training", "human feedback",
    "task batch", "task queue", "annotation task", "labeling task",
]

CROWDSOURCE_KEYWORDS = [
    "crowdsource", "crowdsourcing", "distributed workforce", "community of", "freelancer",
    "remote worker", "gig worker", "contractor", "independent contractor", "on-demand",
    "flexible work", "work from home", "remote work", "platform worker",
]

LOW_BARRIER_KEYWORDS = [
    "no experience required", "no degree required", "anyone can join", "quick start",
    "instant access", "immediate start", "get started today", "simple tasks",
    "easy to join", "no prior experience", "basic skills", "writing skills", "logic skills",
    "bilingual", "native speaker",
]

AUTOMATED_ONBOARDING_KEYWORDS = [
    "online assessment", "automated onboarding", "self-serve", "sign up and start",
    "quick test", "online test", "automated test", "assessment quiz", "qualification test",
    "no interview", "no application", "instant approval",
]

SPECIALIZED_DEGREE_KEYWORDS = [
    "phd required", "phd preferred", "doctorate", "masters required", "master's degree required",
    "specialized degree", "advanced degree required", "research experience required",
    "10+ years", "15+ years",
]

DOMAIN_SPECIFIC_KEYWORDS = {
    "coding": ["software engineer", "developer", "programming", "code review", "debugging", "python expert"],
    "medical": ["medical", "clinical", "healthcare", "physician", "nurse", "medical degree"],
    "legal": ["legal", "attorney", "lawyer", "paralegal", "law degree", "bar exam"],
    "math": ["mathematics", "quantitative", "statistics", "calculus", "algebra", "mathematical proof"],
    "science": ["science", "scientific", "research paper", "peer review", "laboratory"],
}

def compute_generalist_score(text: str, name: str = "") -> dict:
    """
    Compute a generalist platform score from 0.0 to 1.0.
    Returns a dict with score, signals, and classification details.
    """
    text_lower = (text + " " + name).lower()
    signals_found = []
    score = 0.0

    # Check micro-task signals (weight: 0.35)
    micro_task_hits = [kw for kw in MICRO_TASK_KEYWORDS if kw in text_lower]
    if micro_task_hits:
        micro_score = min(len(micro_task_hits) / 3, 1.0) * 0.35
        score += micro_score
        signals_found.extend([f"micro_task:{kw}" for kw in micro_task_hits[:3]])

    # Check crowdsourcing signals (weight: 0.25)
    crowd_hits = [kw for kw in CROWDSOURCE_KEYWORDS if kw in text_lower]
    if crowd_hits:
        crowd_score = min(len(crowd_hits) / 3, 1.0) * 0.25
        score += crowd_score
        signals_found.extend([f"crowdsource:{kw}" for kw in crowd_hits[:3]])

    # Check low barrier signals (weight: 0.20)
    low_barrier_hits = [kw for kw in LOW_BARRIER_KEYWORDS if kw in text_lower]
    if low_barrier_hits:
        low_barrier_score = min(len(low_barrier_hits) / 2, 1.0) * 0.20
        score += low_barrier_score
        signals_found.extend([f"low_barrier:{kw}" for kw in low_barrier_hits[:2]])

    # Check automated onboarding (weight: 0.20)
    auto_onboard_hits = [kw for kw in AUTOMATED_ONBOARDING_KEYWORDS if kw in text_lower]
    has_automated_onboarding = len(auto_onboard_hits) > 0
    if auto_onboard_hits:
        score += min(len(auto_onboard_hits) / 2, 1.0) * 0.20
        signals_found.extend([f"auto_onboard:{kw}" for kw in auto_onboard_hits[:2]])

    # Penalize for specialized degree requirement (weight: -0.30)
    degree_hits = [kw for kw in SPECIALIZED_DEGREE_KEYWORDS if kw in text_lower]
    requires_specialized_degree = len(degree_hits) > 0
    if degree_hits:
        score = max(0.0, score - 0.30)
        signals_found.extend([f"degree_req:{kw}" for kw in degree_hits[:2]])

    # Detect domain focus
    domain_focus = "general"
    domain_scores = {}
    for domain, keywords in DOMAIN_SPECIFIC_KEYWORDS.items():
        hits = [kw for kw in keywords if kw in text_lower]
        if hits:
            domain_scores[domain] = len(hits)

    if domain_scores:
        domain_focus = max(domain_scores, key=domain_scores.get)

    # Determine company type
    is_generalist = score >= 0.40
    if is_generalist and domain_focus == "general":
        company_type = "generalist"
    elif is_generalist and domain_focus != "general":
        company_type = "hybrid"
    elif domain_focus != "general":
        company_type = "domain_specific"
    else:
        company_type = "unknown"

    uses_micro_tasks = len(micro_task_hits) >= 2

    return {
        "is_generalist_platform": is_generalist,
        "generalist_score": round(min(score, 1.0), 3),
        "company_type": company_type,
        "domain_focus": domain_focus,
        "requires_specialized_degree": requires_specialized_degree,
        "has_automated_onboarding": has_automated_onboarding,
        "uses_micro_tasks": uses_micro_tasks,
        "signals": signals_found,
    }
