// the step by step guides. target = a data-tour="..." attribute somewhere on the page.
// if the target isnt there (empty list etc) the card shows `missing` instead and sits in the middle

export type TourStep = {
  route?: string;
  target?: string;
  title: string;
  body: string;
  missing?: string;
};

export type Guide = {
  id: string;
  title: string;
  blurb: string;
  steps: TourStep[];
};

export const WELCOME: Guide = {
  id: "welcome",
  title: "Welcome tour",
  blurb: "A quick look around, 30 seconds",
  steps: [
    {
      title: "Hi neighbour, welcome to LendLoop!",
      body: "This is where people on your street share the stuff they don't use every day. Let me show you around real quick",
    },
    { target: "nav-browse", title: "Browse", body: "Everything your neighbours lend. Find something and ask for the days you need" },
    { target: "nav-listings", title: "My listings", body: "The tools you lend out. Adding one takes about a minute" },
    { target: "nav-requests", title: "My requests", body: "Things you asked to borrow, and where each request is at" },
    { target: "nav-incoming", title: "Incoming requests", body: "When someone wants one of your tools, you approve or decline it here" },
    {
      target: "guide-button",
      title: "Need help later?",
      body: "Open the quick guide anytime. It walks you through borrowing, lending and handling requests step by step",
    },
  ],
};

export const GUIDES: Guide[] = [
  {
    id: "borrow",
    title: "How to borrow something",
    blurb: "Find a tool, pick your dates, send a request",
    steps: [
      { route: "/dashboard", target: "category-filter", title: "Pick a category", body: "Or just scroll, everything your neighbours lend is listed below" },
      {
        route: "/dashboard",
        target: "tool-list",
        title: "Find what you need",
        body: "Each card shows who lends it, the condition, and if it's free or already booked",
        missing: "No tools listed yet. Once a neighbour lists something it shows up here",
      },
      {
        route: "/dashboard",
        target: "borrow-button",
        title: "Ask to borrow",
        body: "Pick the days you need it and add a short note. The owner gets a notification",
        missing: "There's nothing you can ask for right now. When there is, the Ask to borrow button sits on the tool card",
      },
      {
        route: "/dashboard/requests",
        target: "request-list",
        title: "Follow your request",
        body: "See when it gets approved. You can still cancel while it's waiting for the owner",
        missing: "Your requests show up on this page after you send one",
      },
    ],
  },
  {
    id: "lend",
    title: "How to lend your tool",
    blurb: "List something so neighbours can ask for it",
    steps: [
      {
        route: "/dashboard/listings",
        target: "add-tool",
        title: "List a tool",
        body: "Give it a name, a category and the condition. Neighbours see it right away",
      },
      {
        route: "/dashboard/listings",
        target: "listing-list",
        title: "Your listings",
        body: "Edit or delete them anytime. An orange dot means someone asked for it",
        missing: "Your tools show up here once you list one",
      },
      { target: "nav-incoming", title: "Requests land here", body: "You decide who borrows what and when" },
    ],
  },
  {
    id: "incoming",
    title: "How to handle a request",
    blurb: "Approve, decline, and mark it returned",
    steps: [
      {
        route: "/dashboard/incoming",
        target: "incoming-list",
        title: "Requests for your stuff",
        body: "New requests on top, things you lent out below",
        missing: "No requests yet. This is where they show up",
      },
      {
        route: "/dashboard/incoming",
        target: "approve-actions",
        title: "Approve or decline",
        body: "Approving books those days for that neighbour. They get notified either way",
        missing: "When a request comes in, the Approve and Decline buttons show up on it",
      },
      {
        route: "/dashboard/incoming",
        target: "return-button",
        title: "Got it back?",
        body: "Mark it returned so it's free again (before the loan starts this button says Cancel booking). If it's late, the borrower gets a friendly reminder automatically",
        missing: "After you lend something out, a Mark returned button shows up here",
      },
    ],
  },
];
