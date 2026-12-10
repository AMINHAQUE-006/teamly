const professionalTemplates = {
  leaveApply: [
    {
      title: "Leave request: {{firstName}}",
      message:
        "Employee ID: {{employeeId}} has applied for {{leaveTypeCode}} leave.",
    },
    {
      title: "New leave application: {{firstName}}",
      message:
        "Employee ID: {{employeeId}} submitted a leave request for review.",
    },
  ],
  leaveApproved: [
    {
      title: "Leave approved: {{firstName}}",
      message:
        "Employee ID: {{employeeId}}'s {{leaveTypeCode}} leave request has been approved.",
    },
    {
      title: "{{firstName}}'s leave is confirmed",
      message:
        "Employee ID: {{employeeId}} leave application has been given the green light.",
    },
  ],
  leaveRejected: [
    {
      title: "Leave rejected: {{firstName}}",
      message:
        "Employee ID: {{employeeId}}'s {{leaveTypeCode}} leave request has been declined.",
    },
    {
      title: "Leave not approved: {{firstName}}",
      message:
        "Employee ID: {{employeeId}}'s leave application could not be accommodated.",
    },
  ],
};

const personalTemplates = {
  leaveApply: [
    {
      title: "🏖️ Holiday Mode: Requested",
      message:
        "Leave application submitted, {{firstName}}. Fingers crossed! 🤞",
    },
    {
      title: "📋 Application Sent!",
      message: "Your leave request is in, {{firstName}}. Time to wait and see 😌",
    },
    {
      title: "🌴 Beach Vibes Incoming?",
      message: "Leave applied, {{firstName}}. Rest mode pending approval 🛌",
    },
  ],
  leaveApproved: [
    {
      title: "✅ It's a Go, {{firstName}}!",
      message: "Your leave is approved. Time to recharge guilt-free 🏖️",
    },
    {
      title: "🎉 Green Light!",
      message: "Pack your bags, {{firstName}} — leave approved! 🧳",
    },
    {
      title: "🥳 Approved & Ready",
      message: "Rest mode: unlocked, {{firstName}}. Enjoy every second 😴",
    },
  ],
  leaveRejected: [
    {
      title: "😔 Not This Time, {{firstName}}",
      message:
        "Your leave request wasn't approved. Check with your manager for details.",
    },
    {
      title: "🚫 Leave Declined",
      message:
        "Hang tight, {{firstName}} — your request didn't make it through this time.",
    },
    {
      title: "📋 Request Closed",
      message: "Your leave application was rejected, {{firstName}}. Balance restored 💼",
    },
  ],
};

function fillTemplate(template, data) {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => data[key] || "");
}

function getRandomTemplate(templates, category) {
  const list = templates[category];
  if (!list) return null;
  return list[Math.floor(Math.random() * list.length)];
}

export function generateMessages({
  type,
  firstName,
  employeeId,
  leaveTypeCode,
  status,
}) {
  const categoryByType = {
    apply: "leaveApply",
    approve: "leaveApproved",
    reject: "leaveRejected",
  };
  const category = categoryByType[type];
  const professional = getRandomTemplate(professionalTemplates, category);
  const personal = getRandomTemplate(personalTemplates, category);
  const templateData = { firstName, employeeId, leaveTypeCode, status };

  return {
    professional: professional
      ? {
          title: fillTemplate(professional.title, templateData),
          message: fillTemplate(professional.message, templateData),
        }
      : null,
    personal: personal
      ? {
          title: fillTemplate(personal.title, templateData),
          message: fillTemplate(personal.message, templateData),
        }
      : null,
  };
}
