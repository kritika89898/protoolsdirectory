export type GuideResource = {
  slug: string;
  name: string;
  url: string;
  type: string;
  primaryTask: string;
  summary: string;
  loginRequired: boolean | null;
  installationRequired: boolean | null;
  pricing: string;
  categories: string[];
  tasks: string[];
  features: string[];
};

export type GuideStep = { title: string; detail: string };

export function guideTitle(resource: GuideResource) {
  const task = resource.primaryTask.replace(/[.!?]+$/, "");
  return `How to ${task.charAt(0).toLowerCase()}${task.slice(1)} with ${resource.name}`;
}

export function guideDuration(resource: GuideResource) {
  if (resource.type === "developer_resource") return "15–25 min";
  if (resource.type === "reference_site") return "8–15 min";
  return "5–10 min";
}

export function buildGuide(resource: GuideResource): GuideStep[] {
  const steps: GuideStep[] = [
    {
      title: "Define the result you need",
      detail: `Write down the specific outcome before opening the site. For this guide, the goal is to ${lower(resource.primaryTask)}. A clear target makes it easier to judge whether the result is useful.`,
    },
    setupStep(resource),
  ];

  if (resource.features.length) {
    steps.push({
      title: `Start with ${resource.features[0]}`,
      detail: resource.features.length > 1
        ? `Use the core capability first, then explore ${resource.features.slice(1, 3).join(" and ")}. Work with one change at a time so you can see what improves the result.`
        : "Use the main capability in a small test before committing to a larger task. Keep the first attempt simple and easy to compare.",
    });
  } else {
    steps.push({
      title: "Run a small first attempt",
      detail: `Begin with a limited example of “${resource.tasks[0] || resource.primaryTask}.” This lets you understand the interface without risking important work.`,
    });
  }

  steps.push(...workflowSteps(resource));
  return steps;
}

export function guideChecklist(resource: GuideResource) {
  const items = [
    `The result supports the original goal: ${resource.primaryTask}`,
    "Important names, numbers, links, and details have been checked",
    "No sensitive information was entered unnecessarily",
  ];
  if (resource.pricing === "unknown") items.push("Pricing or usage limits were checked on the official website");
  if (resource.loginRequired === null) items.push("Account requirements were confirmed before starting important work");
  return items;
}

function setupStep(resource: GuideResource): GuideStep {
  const requirements = resource.installationRequired === true
    ? "Complete the required installation using instructions from the official website."
    : resource.installationRequired === false
      ? "No installation is stated as required, so you can begin in the browser."
      : "Check the official site for any installation requirement before continuing.";
  const login = resource.loginRequired === true
    ? "Sign in using the official account flow."
    : resource.loginRequired === false
      ? "No login is stated as required."
      : "Confirm whether an account is needed for the feature you plan to use.";
  return { title: "Open the official website and check access", detail: `${requirements} ${login} Avoid unofficial copies or unrelated redirects.` };
}

function workflowSteps(resource: GuideResource): GuideStep[] {
  if (resource.type === "reference_site") return [
    { title: "Search with a focused question", detail: `Use a precise query related to “${resource.tasks[0] || resource.primaryTask}.” Review the surrounding context instead of relying on a single line or result.` },
    { title: "Compare and cross-check", detail: "Open the most relevant sections, compare important details, and verify time-sensitive or high-stakes information with an additional reliable source." },
    { title: "Capture an actionable summary", detail: "Record the answer, the source link, and anything that still needs confirmation. Turn the research into the next concrete action." },
  ];
  if (resource.type === "developer_resource") return [
    { title: "Test the smallest working example", detail: "Use a disposable example or development environment first. Confirm the expected behavior before adapting anything to an important project." },
    { title: "Adapt one element at a time", detail: "Change inputs, configuration, or code in small steps. Keep the official documentation nearby and note any assumptions." },
    { title: "Validate before integrating", detail: "Test normal use, edge cases, accessibility, and failure behavior. Keep a rollback path before introducing the result into production work." },
  ];
  if (resource.type === "interactive") return [
    { title: "Explore one control at a time", detail: "Change a single element, observe the effect, and then try a second variation. This makes the interface easier to learn and the outcome easier to reproduce." },
    { title: "Create two contrasting versions", detail: "Make one safe version and one more experimental version. Compare them against the outcome you defined in step one." },
    { title: "Save or document the result", detail: "Use the site’s available save or sharing option when present. If none is available, record the useful settings or steps without assuming the site stores them." },
  ];
  return [
    { title: "Use a copy of your input first", detail: "When working with files or text, keep the original untouched. Use a small representative sample until you understand the output." },
    { title: "Review the output carefully", detail: "Check completeness, formatting, accuracy, and privacy. Do not assume a generated or converted result is correct simply because the process completed." },
    { title: "Save the final version deliberately", detail: "Use a clear filename or destination, keep the original when useful, and note any settings needed to repeat the result." },
  ];
}

function lower(value: string) { return `${value.charAt(0).toLowerCase()}${value.slice(1).replace(/[.!?]+$/, "")}`; }
