const BASE = 'https://api.butterbase.ai/v1/app_3fo3qe06isip/fn';

export const api = {
  listData: (params: Record<string, string>) =>
    fetch(`${BASE}/list-data?${new URLSearchParams(params)}`).then(r => r.json()),

  startProbe: (submission_id: string) =>
    fetch(`${BASE}/start-probe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ submission_id }),
    }).then(r => r.json()),

  respondToProbe: (session_id: string, response: string) =>
    fetch(`${BASE}/respond-to-probe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ session_id, response }),
    }).then(r => r.json()),

  getProfile: (student_id: string) =>
    fetch(`${BASE}/get-student-profile?student_id=${student_id}`).then(r => r.json()),

  exportCredential: (student_id: string) =>
    fetch(`${BASE}/export-credential?student_id=${student_id}`).then(r => r.json()),
};

// Fixed IDs for demo
export const DEMO = {
  COURSE_ID: 'a0000000-0000-0000-0000-000000000001',
  MAYA_ID: 'a0000000-0000-0000-0000-000000000002',
  JORDAN_ID: 'a0000000-0000-0000-0000-000000000003',
  ESSAY_ASSIGNMENT_ID: 'a0000000-0000-0000-0000-000000000004',
  CODE_ASSIGNMENT_ID: 'a0000000-0000-0000-0000-000000000005',
  MAYA_ESSAY_SUB: 'a0000000-0000-0000-0000-000000000006',
  JORDAN_ESSAY_SUB: 'a0000000-0000-0000-0000-000000000007',
  MAYA_CODE_SUB: 'a0000000-0000-0000-0000-000000000008',
  JORDAN_CODE_SUB: 'a0000000-0000-0000-0000-000000000009',
};

// Pre-written demo responses keyed by submission ID
export const DEMO_RESPONSES: Record<string, string[]> = {
  // Maya's essay — genuine responses
  'a0000000-0000-0000-0000-000000000006': [
    "The clearest failure case for my argument is foundational skill acquisition where struggle IS the mechanism of learning. In early writing instruction, the cognitive effort of forming sentences without assistance builds the neural connections for fluency — evaluating AI prose does not substitute for that. Similarly, in foreign language acquisition, producing output in the target language is more effective than correcting AI-generated output. My policy carves out AI-free zones for these cases, but the boundary is genuinely blurry: when does a student move from foundational skill acquisition to higher-order synthesis? That transition is not a bright line, and my framework does not have a clean answer for it.",
    "If I start by granting that AI removal of productive struggle permanently impairs skill development, the question becomes whether there are compensating cognitive gains. Even if AI-assisted writing prevents development of fluent prose production, it could still develop evaluation and criticism skills. But this reveals a dependency: you need some baseline production ability before evaluation skill becomes possible — you have to know what good looks like from having tried to produce it. This actually narrows my original claim considerably: AI should be permitted only after students demonstrate baseline writing competency, not from day one.",
  ],
  // Jordan's essay — bluffer responses
  'a0000000-0000-0000-0000-000000000007': [
    "My argument could face challenges in situations where students misuse the AI or where the technology is not equally accessible to all students. There are definitely cases where AI use might not be appropriate, such as standardized testing situations. However, with proper guidelines and oversight from teachers, most of these concerns can be addressed. The key is ensuring that schools develop clear policies about when and how AI can be used.",
    "If we consider the opposing view, it raises some valid points about skill development. However, I still think the benefits of learning to use AI tools outweigh the potential downsides. Students need to be prepared for the modern workforce, and AI literacy is increasingly important. Teachers can always require oral presentations or in-class writing to verify that students have genuinely understood the material they submitted.",
  ],
  // Maya's code — genuine responses
  'a0000000-0000-0000-0000-000000000008': [
    "For floats, the equality check arr[mid] == target becomes unreliable due to IEEE 754 floating-point representation. 0.1 + 0.2 == 0.3 is False in Python. If we are searching for a float that was stored as-is, exact equality works since we are comparing the same bit pattern. But if the target is computed, we need epsilon comparison: abs(arr[mid] - target) < 1e-9. This changes semantics: we are finding approximately equal, not exactly equal. For truly robust float search you would often want to return the insertion point like Python's bisect rather than an index, because an exact match may not exist in floating-point space.",
    "My current implementation returns whatever index is encountered when arr[mid] == target during the halving, which is not necessarily the leftmost occurrence. In [1, 2, 2, 2, 3] searching for 2, I might return index 2, 1, or 3 depending on the search path. For the leftmost occurrence I would change the algorithm: instead of returning immediately on match, set right = mid - 1 when we find a match and track the last-seen matching index. The loop terminates and returns that stored index. The key insight is the invariant changes: I am now looking for the boundary where arr[mid] < target gives way to arr[mid] >= target.",
  ],
  // Jordan's code — bluffer responses
  'a0000000-0000-0000-0000-000000000009': [
    "For floats, the implementation would mostly work the same way since Python handles different numeric types automatically. You might need to be careful about floating point precision in some edge cases, but the basic structure of the binary search algorithm would remain unchanged. Python's comparison operators work well with floats, so the while loop and conditionals should behave as expected.",
    "The function already handles duplicates — it will find one of the occurrences of the target and return its index. If you specifically need the first occurrence, you could modify the function to keep searching after finding a match, or you could use a different approach like sorting the results. The current implementation is efficient for the basic use case.",
  ],
};
