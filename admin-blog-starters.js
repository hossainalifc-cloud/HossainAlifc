/* Three starter articles, added as DRAFTS so visitors see nothing until the owner publishes them. */
const post = (id, title, excerpt, paragraphs) => ({id, title, category: 'YouTube SEO', date: new Date().toISOString().slice(0, 10), status: 'draft', featuredImage: '', seoTitle: title, metaDescription: excerpt, excerpt, content: paragraphs.join('\n\n')});
export const starterPosts = () => [
  post('youtube-seo-checklist-before-publishing', 'YouTube SEO Checklist: 7 Things to Do Before You Publish', 'A short checklist that helps viewers and YouTube understand your video before it goes live.', [
    'Good YouTube SEO starts before the upload. Run through this list for every video.',
    '1. Pick one search phrase. Type your topic into YouTube search and read the suggestions. Choose the phrase that matches what your video really answers.',
    '2. Put that phrase near the start of the title, then give people a reason to click. Keep the promise honest.',
    '3. Write the first two lines of the description for a person. Say what the viewer will get.',
    '4. Make a thumbnail that is readable on a phone: one subject, strong contrast and very few words.',
    '5. Add chapters when the video has clear steps. They help viewers find the part they need.',
    '6. Plan the first 30 seconds. Confirm the topic quickly so people know they are in the right place.',
    '7. Add an end screen that points to the next most useful video.',
    'After publishing, check click-through rate and audience retention in YouTube Studio and improve one thing at a time.']),
  post('low-views-how-to-find-the-reason', 'Why Your Videos Get Low Views and How to Find the Reason', 'Use YouTube Studio to see whether the problem is reach, clicks or watch time.', [
    'Low views can have different causes, so look at the data before changing everything.',
    'Low impressions: YouTube is not showing the video to many people yet. Check whether the topic has an audience and whether your title and description describe it clearly.',
    'Impressions but few clicks: the title and thumbnail are not convincing. Compare them with other videos shown for the same search.',
    'Clicks but people leave early: the opening does not match the promise, or it takes too long to start. Watch the retention graph and note where viewers drop.',
    'Change one thing, wait for enough data, then compare. Changing several things at once hides what worked.']),
  post('monetization-readiness-basics', 'Preparing Your Channel for YouTube Monetization', 'What to get in order before you apply to the YouTube Partner Program.', [
    'Monetization depends on meeting YouTube\u2019s current thresholds and passing a policy review. No one can honestly guarantee approval.',
    'Check the latest requirements inside YouTube Studio, under Earn, because they can change.',
    'Publish original content. Reused clips without meaningful commentary or editing are a common reason for rejection.',
    'Read the channel monetization policies and review older uploads for copyright and advertiser-friendly problems.',
    'Never buy views or subscribers. Artificial engagement breaks YouTube\u2019s rules and can cost you the channel.'])
];
