import type {
  AnalysisRecord,
  AnalyzedQuestion,
  PaperSummary,
} from '../types/analysis.ts';
import { computeAnalysisMetrics } from '../utils/analytics.ts';

const demoQuestions: AnalyzedQuestion[] = [
  // ===================== 2021 PAPER (10 questions) =====================
  {
    id: 'demo-2021-1',
    paperId: 'paper-2021',
    paperTitle: 'End Semester Exam 2021',
    year: 2021,
    questionNumber: 'Q1',
    originalText:
      'Construct a Binary Search Tree (BST) for the keys 45, 22, 77, 11, 30, 60, 90, 25 and write the algorithm to delete a node with two children.',
    topic: 'Binary Search Trees',
    chapter: 'Trees & Heaps',
    category: 'Algorithm & Design',
    confidence: 0.97,
    similarityGroupId: 'bst-construct-delete',
    similarityLabel: 'BST construction and node deletion algorithm',
    marks: 10,
  },
  {
    id: 'demo-2021-2',
    paperId: 'paper-2021',
    paperTitle: 'End Semester Exam 2021',
    year: 2021,
    questionNumber: 'Q2',
    originalText:
      'Define an AVL tree. Explain LL, RR, LR, and RL rotations with neat diagrams and balance factors.',
    topic: 'AVL Trees & Rotations',
    chapter: 'Trees & Heaps',
    category: 'Conceptual',
    confidence: 0.98,
    similarityGroupId: 'avl-rotations-insert',
    similarityLabel: 'AVL tree rotations and balance factor maintenance',
    marks: 10,
  },
  {
    id: 'demo-2021-3',
    paperId: 'paper-2021',
    paperTitle: 'End Semester Exam 2021',
    year: 2021,
    questionNumber: 'Q3',
    originalText:
      'Apply Dijkstra’s shortest path algorithm to a weighted directed graph starting from vertex A and trace the distance table at each step.',
    topic: 'Shortest Path Algorithms',
    chapter: 'Graphs',
    category: 'Numerical',
    confidence: 0.96,
    similarityGroupId: 'dijkstra-shortest-path',
    similarityLabel: 'Dijkstra’s shortest path trace and complexity',
    marks: 10,
  },
  {
    id: 'demo-2021-4',
    paperId: 'paper-2021',
    paperTitle: 'End Semester Exam 2021',
    year: 2021,
    questionNumber: 'Q4',
    originalText:
      'Compare Breadth-First Search (BFS) and Depth-First Search (DFS) in terms of data structures used, time complexity, and practical applications.',
    topic: 'Graph Traversals (BFS & DFS)',
    chapter: 'Graphs',
    category: 'Comparison',
    confidence: 0.97,
    similarityGroupId: 'bfs-vs-dfs',
    similarityLabel: 'Compare BFS and DFS traversal algorithms',
    marks: 8,
  },
  {
    id: 'demo-2021-5',
    paperId: 'paper-2021',
    paperTitle: 'End Semester Exam 2021',
    year: 2021,
    questionNumber: 'Q5',
    originalText:
      'Write the Quick Sort algorithm using the partition procedure. Sort the array [38, 27, 43, 3, 9, 82, 10] and state its best and worst-case time complexities.',
    topic: 'Quick Sort & Merge Sort',
    chapter: 'Sorting & Searching',
    category: 'Algorithm & Design',
    confidence: 0.96,
    similarityGroupId: 'quicksort-analysis',
    similarityLabel: 'Quick Sort algorithm, trace, and complexity',
    marks: 10,
  },
  {
    id: 'demo-2021-6',
    paperId: 'paper-2021',
    paperTitle: 'End Semester Exam 2021',
    year: 2021,
    questionNumber: 'Q6',
    originalText:
      'Convert the infix expression A + (B * C - (D / E ^ F) * G) * H into its equivalent postfix expression using a stack.',
    topic: 'Stacks & Expression Evaluation',
    chapter: 'Linear Data Structures',
    category: 'Numerical',
    confidence: 0.95,
    similarityGroupId: 'infix-to-postfix',
    similarityLabel: 'Infix to postfix conversion using a stack',
    marks: 8,
  },
  {
    id: 'demo-2021-7',
    paperId: 'paper-2021',
    paperTitle: 'End Semester Exam 2021',
    year: 2021,
    questionNumber: 'Q7',
    originalText:
      'Write an algorithm to reverse a singly linked list iteratively and analyze its time and space complexity.',
    topic: 'Linked Lists',
    chapter: 'Linear Data Structures',
    category: 'Algorithm & Design',
    confidence: 0.95,
    similarityGroupId: 'reverse-linked-list',
    similarityLabel: 'Reversing a singly linked list',
    marks: 8,
  },
  {
    id: 'demo-2021-8',
    paperId: 'paper-2021',
    paperTitle: 'End Semester Exam 2021',
    year: 2021,
    questionNumber: 'Q8',
    originalText:
      'Explain linear probing and separate chaining for collision resolution in hash tables. Discuss the issue of primary clustering.',
    topic: 'Collision Resolution',
    chapter: 'Hashing',
    category: 'Conceptual',
    confidence: 0.96,
    similarityGroupId: 'hash-collision-methods',
    similarityLabel: 'Hash table collision resolution and clustering',
    marks: 8,
  },
  {
    id: 'demo-2021-9',
    paperId: 'paper-2021',
    paperTitle: 'End Semester Exam 2021',
    year: 2021,
    questionNumber: 'Q9',
    originalText:
      'What is a circular queue? Explain how it overcomes the limitation of a linear array queue with enqueue and dequeue conditions.',
    topic: 'Queues & Circular Queues',
    chapter: 'Linear Data Structures',
    category: 'Conceptual',
    confidence: 0.94,
    similarityGroupId: 'circular-queue-ops',
    similarityLabel: 'Circular queue operations and advantages',
    marks: 6,
  },
  {
    id: 'demo-2021-10',
    paperId: 'paper-2021',
    paperTitle: 'End Semester Exam 2021',
    year: 2021,
    questionNumber: 'Q10',
    originalText:
      'Define a sparse matrix and represent a given 5x6 sparse matrix using the 3-tuple (triplet) representation. Also write an algorithm for fast transpose.',
    topic: 'Sparse Matrices',
    chapter: 'Linear Data Structures',
    category: 'Application',
    confidence: 0.93,
    similarityGroupId: 'sparse-matrix-triplet',
    similarityLabel: 'Sparse matrix 3-tuple representation',
    marks: 8,
  },

  // ===================== 2022 PAPER (11 questions) =====================
  {
    id: 'demo-2022-1',
    paperId: 'paper-2022',
    paperTitle: 'End Semester Exam 2022',
    year: 2022,
    questionNumber: 'Q1',
    originalText:
      'Insert the elements 50, 30, 70, 20, 40, 60, 80 into an initially empty BST. Show the tree after deleting 30 and 50 and provide the deletion steps.',
    topic: 'Binary Search Trees',
    chapter: 'Trees & Heaps',
    category: 'Numerical',
    confidence: 0.97,
    similarityGroupId: 'bst-construct-delete',
    similarityLabel: 'BST construction and node deletion algorithm',
    marks: 10,
  },
  {
    id: 'demo-2022-2',
    paperId: 'paper-2022',
    paperTitle: 'End Semester Exam 2022',
    year: 2022,
    questionNumber: 'Q2',
    originalText:
      'Build an AVL tree by inserting the keys 14, 17, 11, 7, 53, 4, 13, 12, 8 sequentially. Clearly identify every rotation performed.',
    topic: 'AVL Trees & Rotations',
    chapter: 'Trees & Heaps',
    category: 'Numerical',
    confidence: 0.98,
    similarityGroupId: 'avl-rotations-insert',
    similarityLabel: 'AVL tree rotations and balance factor maintenance',
    marks: 10,
  },
  {
    id: 'demo-2022-3',
    paperId: 'paper-2022',
    paperTitle: 'End Semester Exam 2022',
    year: 2022,
    questionNumber: 'Q3',
    originalText:
      'Explain Heap Sort with an algorithm. Build a max-heap from the array [12, 11, 13, 5, 6, 7] and demonstrate the sorting passes.',
    topic: 'Heaps & Priority Queues',
    chapter: 'Trees & Heaps',
    category: 'Algorithm & Design',
    confidence: 0.95,
    similarityGroupId: 'heapsort-maxheap',
    similarityLabel: 'Max-heap construction and Heap Sort',
    marks: 10,
  },
  {
    id: 'demo-2022-4',
    paperId: 'paper-2022',
    paperTitle: 'End Semester Exam 2022',
    year: 2022,
    questionNumber: 'Q4',
    originalText:
      'What is a threaded binary tree? Explain right in-threaded binary trees and write an algorithm for inorder traversal without recursion or stack.',
    topic: 'Threaded Binary Trees',
    chapter: 'Trees & Heaps',
    category: 'Conceptual',
    confidence: 0.94,
    similarityGroupId: 'threaded-bt-inorder',
    similarityLabel: 'Threaded binary tree inorder traversal',
    marks: 8,
  },
  {
    id: 'demo-2022-5',
    paperId: 'paper-2022',
    paperTitle: 'End Semester Exam 2022',
    year: 2022,
    questionNumber: 'Q5',
    originalText:
      'Find the single-source shortest path from source vertex S using Dijkstra’s algorithm. Explain why Dijkstra’s algorithm fails with negative edge weights.',
    topic: 'Shortest Path Algorithms',
    chapter: 'Graphs',
    category: 'Numerical',
    confidence: 0.96,
    similarityGroupId: 'dijkstra-shortest-path',
    similarityLabel: 'Dijkstra’s shortest path trace and complexity',
    marks: 10,
  },
  {
    id: 'demo-2022-6',
    paperId: 'paper-2022',
    paperTitle: 'End Semester Exam 2022',
    year: 2022,
    questionNumber: 'Q6',
    originalText:
      'Differentiate between Prim’s and Kruskal’s algorithms for finding a Minimum Spanning Tree. Trace Kruskal’s algorithm on a connected weighted graph.',
    topic: 'Minimum Spanning Trees',
    chapter: 'Graphs',
    category: 'Comparison',
    confidence: 0.96,
    similarityGroupId: 'prim-vs-kruskal',
    similarityLabel: 'Prim’s and Kruskal’s MST comparison and trace',
    marks: 10,
  },
  {
    id: 'demo-2022-7',
    paperId: 'paper-2022',
    paperTitle: 'End Semester Exam 2022',
    year: 2022,
    questionNumber: 'Q7',
    originalText:
      'Write the DFS algorithm using an explicit stack and trace the traversal order for the given adjacency list.',
    topic: 'Graph Traversals (BFS & DFS)',
    chapter: 'Graphs',
    category: 'Algorithm & Design',
    confidence: 0.94,
    similarityGroupId: 'bfs-vs-dfs',
    similarityLabel: 'Compare BFS and DFS traversal algorithms',
    marks: 8,
  },
  {
    id: 'demo-2022-8',
    paperId: 'paper-2022',
    paperTitle: 'End Semester Exam 2022',
    year: 2022,
    questionNumber: 'Q8',
    originalText:
      'Explain the divide-and-conquer strategy of Merge Sort. Derive its recurrence relation and prove that its time complexity is O(n log n).',
    topic: 'Quick Sort & Merge Sort',
    chapter: 'Sorting & Searching',
    category: 'Derivation',
    confidence: 0.97,
    similarityGroupId: 'mergesort-recurrence',
    similarityLabel: 'Merge Sort divide-and-conquer and recurrence derivation',
    marks: 10,
  },
  {
    id: 'demo-2022-9',
    paperId: 'paper-2022',
    paperTitle: 'End Semester Exam 2022',
    year: 2022,
    questionNumber: 'Q9',
    originalText:
      'Compare singly linked lists, doubly linked lists, and arrays with respect to memory overhead, insertion, deletion, and random access.',
    topic: 'Linked Lists',
    chapter: 'Linear Data Structures',
    category: 'Comparison',
    confidence: 0.93,
    similarityGroupId: 'linked-list-vs-array',
    similarityLabel: 'Linked list variants and array comparison',
    marks: 6,
  },
  {
    id: 'demo-2022-10',
    paperId: 'paper-2022',
    paperTitle: 'End Semester Exam 2022',
    year: 2022,
    questionNumber: 'Q10',
    originalText:
      'Given hash function h(k) = k mod 10 and keys 72, 27, 36, 24, 63, 81, 92, insert them using linear probing and quadratic probing. Compare probe counts.',
    topic: 'Collision Resolution',
    chapter: 'Hashing',
    category: 'Numerical',
    confidence: 0.96,
    similarityGroupId: 'hash-collision-methods',
    similarityLabel: 'Hash table collision resolution and clustering',
    marks: 8,
  },
  {
    id: 'demo-2022-11',
    paperId: 'paper-2022',
    paperTitle: 'End Semester Exam 2022',
    year: 2022,
    questionNumber: 'Q11',
    originalText:
      'Implement a circular queue using an array of size N and write routines to check queue-full and queue-empty states without wasting slots.',
    topic: 'Queues & Circular Queues',
    chapter: 'Linear Data Structures',
    category: 'Algorithm & Design',
    confidence: 0.95,
    similarityGroupId: 'circular-queue-ops',
    similarityLabel: 'Circular queue operations and advantages',
    marks: 6,
  },

  // ===================== 2023 PAPER (11 questions) =====================
  {
    id: 'demo-2023-1',
    paperId: 'paper-2023',
    paperTitle: 'End Semester Exam 2023',
    year: 2023,
    questionNumber: 'Q1',
    originalText:
      'Given the inorder sequence D B E A F C G and preorder sequence A B D E C F G, reconstruct the unique binary tree and write its postorder traversal.',
    topic: 'Binary Search Trees',
    chapter: 'Trees & Heaps',
    category: 'Numerical',
    confidence: 0.91,
    similarityGroupId: 'tree-traversal-reconstruct',
    similarityLabel: 'Reconstruct binary tree from traversal sequences',
    marks: 8,
  },
  {
    id: 'demo-2023-2',
    paperId: 'paper-2023',
    paperTitle: 'End Semester Exam 2023',
    year: 2023,
    questionNumber: 'Q2',
    originalText:
      'Write recursive algorithms for insertion, searching, and finding the inorder successor in a Binary Search Tree. Compare average vs worst-case height.',
    topic: 'Binary Search Trees',
    chapter: 'Trees & Heaps',
    category: 'Algorithm & Design',
    confidence: 0.97,
    similarityGroupId: 'bst-construct-delete',
    similarityLabel: 'BST construction and node deletion algorithm',
    marks: 10,
  },
  {
    id: 'demo-2023-3',
    paperId: 'paper-2023',
    paperTitle: 'End Semester Exam 2023',
    year: 2023,
    questionNumber: 'Q3',
    originalText:
      'Compare a standard BST with an AVL tree. Insert 30, 20, 40, 10, 25, 35, 50, 5, 15, 28 into an AVL tree and verify all balance factors.',
    topic: 'AVL Trees & Rotations',
    chapter: 'Trees & Heaps',
    category: 'Numerical',
    confidence: 0.97,
    similarityGroupId: 'avl-rotations-insert',
    similarityLabel: 'AVL tree rotations and balance factor maintenance',
    marks: 10,
  },
  {
    id: 'demo-2023-4',
    paperId: 'paper-2023',
    paperTitle: 'End Semester Exam 2023',
    year: 2023,
    questionNumber: 'Q4',
    originalText:
      'State the properties of a B-Tree of order m. Insert the keys 10, 20, 30, 40, 50, 60, 70 into an initially empty B-Tree of order 3.',
    topic: 'B-Trees',
    chapter: 'Trees & Heaps',
    category: 'Numerical',
    confidence: 0.96,
    similarityGroupId: 'btree-order-insert',
    similarityLabel: 'B-Tree properties and key insertion',
    marks: 10,
  },
  {
    id: 'demo-2023-5',
    paperId: 'paper-2023',
    paperTitle: 'End Semester Exam 2023',
    year: 2023,
    questionNumber: 'Q5',
    originalText:
      'How is a priority queue implemented using a binary min-heap? Trace insert and extract-min operations on a heap of 7 elements.',
    topic: 'Heaps & Priority Queues',
    chapter: 'Trees & Heaps',
    category: 'Application',
    confidence: 0.94,
    similarityGroupId: 'heapsort-maxheap',
    similarityLabel: 'Max-heap construction and Heap Sort',
    marks: 8,
  },
  {
    id: 'demo-2023-6',
    paperId: 'paper-2023',
    paperTitle: 'End Semester Exam 2023',
    year: 2023,
    questionNumber: 'Q6',
    originalText:
      'Write Dijkstra’s algorithm for finding shortest paths in a graph using a priority queue. Compute shortest paths from vertex 0 for the given weighted graph.',
    topic: 'Shortest Path Algorithms',
    chapter: 'Graphs',
    category: 'Algorithm & Design',
    confidence: 0.97,
    similarityGroupId: 'dijkstra-shortest-path',
    similarityLabel: 'Dijkstra’s shortest path trace and complexity',
    marks: 10,
  },
  {
    id: 'demo-2023-7',
    paperId: 'paper-2023',
    paperTitle: 'End Semester Exam 2023',
    year: 2023,
    questionNumber: 'Q7',
    originalText:
      'Compute the Minimum Spanning Tree of the provided 6-vertex network using Prim’s algorithm starting from vertex A and give its total weight.',
    topic: 'Minimum Spanning Trees',
    chapter: 'Graphs',
    category: 'Numerical',
    confidence: 0.95,
    similarityGroupId: 'prim-vs-kruskal',
    similarityLabel: 'Prim’s and Kruskal’s MST comparison and trace',
    marks: 8,
  },
  {
    id: 'demo-2023-8',
    paperId: 'paper-2023',
    paperTitle: 'End Semester Exam 2023',
    year: 2023,
    questionNumber: 'Q8',
    originalText:
      'Compare BFS and DFS graph traversals and show how BFS can be used to find the shortest path in an unweighted graph.',
    topic: 'Graph Traversals (BFS & DFS)',
    chapter: 'Graphs',
    category: 'Comparison',
    confidence: 0.95,
    similarityGroupId: 'bfs-vs-dfs',
    similarityLabel: 'Compare BFS and DFS traversal algorithms',
    marks: 8,
  },
  {
    id: 'demo-2023-9',
    paperId: 'paper-2023',
    paperTitle: 'End Semester Exam 2023',
    year: 2023,
    questionNumber: 'Q9',
    originalText:
      'Contrast Quick Sort and Merge Sort with respect to stability, in-place behavior, auxiliary space, and worst-case time complexity. Trace Quick Sort on [24, 9, 29, 14, 19, 27].',
    topic: 'Quick Sort & Merge Sort',
    chapter: 'Sorting & Searching',
    category: 'Comparison',
    confidence: 0.96,
    similarityGroupId: 'quicksort-analysis',
    similarityLabel: 'Quick Sort algorithm, trace, and complexity',
    marks: 10,
  },
  {
    id: 'demo-2023-10',
    paperId: 'paper-2023',
    paperTitle: 'End Semester Exam 2023',
    year: 2023,
    questionNumber: 'Q10',
    originalText:
      'Evaluate the postfix expression 6 2 3 + - 3 8 2 / + * 2 ^ 3 + using a stack, displaying stack contents after each token.',
    topic: 'Stacks & Expression Evaluation',
    chapter: 'Linear Data Structures',
    category: 'Numerical',
    confidence: 0.95,
    similarityGroupId: 'infix-to-postfix',
    similarityLabel: 'Infix to postfix conversion using a stack',
    marks: 6,
  },
  {
    id: 'demo-2023-11',
    paperId: 'paper-2023',
    paperTitle: 'End Semester Exam 2023',
    year: 2023,
    questionNumber: 'Q11',
    originalText:
      'Define Big-O, Big-Omega, and Big-Theta asymptotic notations formally with graphs. Solve the recurrence T(n) = 2T(n/2) + n using the Master Theorem.',
    topic: 'Asymptotic Notation',
    chapter: 'Algorithm Analysis',
    category: 'Derivation',
    confidence: 0.96,
    similarityGroupId: 'asymptotic-notations',
    similarityLabel: 'Asymptotic notations and Master Theorem',
    marks: 8,
  },

  // ===================== 2024 PAPER (12 questions) =====================
  {
    id: 'demo-2024-1',
    paperId: 'paper-2024',
    paperTitle: 'End Semester Exam 2024',
    year: 2024,
    questionNumber: 'Q1',
    originalText:
      'Construct a Binary Search Tree from [65, 25, 85, 15, 45, 75, 95, 35, 55]. Show the resulting tree after deleting 25 and 65 and explain all three deletion cases.',
    topic: 'Binary Search Trees',
    chapter: 'Trees & Heaps',
    category: 'Algorithm & Design',
    confidence: 0.98,
    similarityGroupId: 'bst-construct-delete',
    similarityLabel: 'BST construction and node deletion algorithm',
    marks: 10,
  },
  {
    id: 'demo-2024-2',
    paperId: 'paper-2024',
    paperTitle: 'End Semester Exam 2024',
    year: 2024,
    questionNumber: 'Q2',
    originalText:
      'Demonstrate the insertion of keys 21, 26, 30, 9, 4, 14, 28, 18, 15, 10 into an empty AVL tree. Label each LL, RR, LR, or RL rotation applied.',
    topic: 'AVL Trees & Rotations',
    chapter: 'Trees & Heaps',
    category: 'Numerical',
    confidence: 0.98,
    similarityGroupId: 'avl-rotations-insert',
    similarityLabel: 'AVL tree rotations and balance factor maintenance',
    marks: 10,
  },
  {
    id: 'demo-2024-3',
    paperId: 'paper-2024',
    paperTitle: 'End Semester Exam 2024',
    year: 2024,
    questionNumber: 'Q3',
    originalText:
      'Explain why Heap Sort runs in O(n log n) worst-case time while Quick Sort can degrade to O(n²). Sort [19, 7, 25, 3, 14, 22, 9] using Heap Sort.',
    topic: 'Heaps & Priority Queues',
    chapter: 'Trees & Heaps',
    category: 'Numerical',
    confidence: 0.95,
    similarityGroupId: 'heapsort-maxheap',
    similarityLabel: 'Max-heap construction and Heap Sort',
    marks: 8,
  },
  {
    id: 'demo-2024-4',
    paperId: 'paper-2024',
    paperTitle: 'End Semester Exam 2024',
    year: 2024,
    questionNumber: 'Q4',
    originalText:
      'What is a Trie (prefix tree)? Insert the words "cat", "car", "cart", "dog", "dove" into a Trie and analyze lookup complexity compared to a hash table.',
    topic: 'Tries & String Indexing',
    chapter: 'Trees & Heaps',
    category: 'Conceptual',
    confidence: 0.94,
    similarityGroupId: 'trie-prefix-tree',
    similarityLabel: 'Trie prefix tree structure and lookup analysis',
    marks: 8,
  },
  {
    id: 'demo-2024-5',
    paperId: 'paper-2024',
    paperTitle: 'End Semester Exam 2024',
    year: 2024,
    questionNumber: 'Q5',
    originalText:
      'Trace Dijkstra’s algorithm on a 6-node directed routing network from node 1 and verify the shortest path distances. Compare briefly with Bellman-Ford.',
    topic: 'Shortest Path Algorithms',
    chapter: 'Graphs',
    category: 'Application',
    confidence: 0.97,
    similarityGroupId: 'dijkstra-shortest-path',
    similarityLabel: 'Dijkstra’s shortest path trace and complexity',
    marks: 10,
  },
  {
    id: 'demo-2024-6',
    paperId: 'paper-2024',
    paperTitle: 'End Semester Exam 2024',
    year: 2024,
    questionNumber: 'Q6',
    originalText:
      'Define topological sorting for a Directed Acyclic Graph (DAG). Apply Kahn’s algorithm to determine a valid course prerequisite ordering for the given graph.',
    topic: 'Topological Sorting',
    chapter: 'Graphs',
    category: 'Application',
    confidence: 0.95,
    similarityGroupId: 'topological-sort-dag',
    similarityLabel: 'Topological sorting of a DAG using Kahn’s algorithm',
    marks: 8,
  },
  {
    id: 'demo-2024-7',
    paperId: 'paper-2024',
    paperTitle: 'End Semester Exam 2024',
    year: 2024,
    questionNumber: 'Q7',
    originalText:
      'Apply Kruskal’s algorithm using Disjoint Set Union (Union-Find) to construct a Minimum Spanning Tree for a given weighted undirected graph.',
    topic: 'Minimum Spanning Trees',
    chapter: 'Graphs',
    category: 'Numerical',
    confidence: 0.96,
    similarityGroupId: 'prim-vs-kruskal',
    similarityLabel: 'Prim’s and Kruskal’s MST comparison and trace',
    marks: 8,
  },
  {
    id: 'demo-2024-8',
    paperId: 'paper-2024',
    paperTitle: 'End Semester Exam 2024',
    year: 2024,
    questionNumber: 'Q8',
    originalText:
      'Explain BFS and DFS traversals with complexity bounds and detect whether a directed graph contains a cycle using DFS.',
    topic: 'Graph Traversals (BFS & DFS)',
    chapter: 'Graphs',
    category: 'Algorithm & Design',
    confidence: 0.95,
    similarityGroupId: 'bfs-vs-dfs',
    similarityLabel: 'Compare BFS and DFS traversal algorithms',
    marks: 8,
  },
  {
    id: 'demo-2024-9',
    paperId: 'paper-2024',
    paperTitle: 'End Semester Exam 2024',
    year: 2024,
    questionNumber: 'Q9',
    originalText:
      'Write the Merge Sort algorithm, derive its time complexity via recurrence relation, and discuss its advantage when sorting linked lists or large external files.',
    topic: 'Quick Sort & Merge Sort',
    chapter: 'Sorting & Searching',
    category: 'Derivation',
    confidence: 0.96,
    similarityGroupId: 'mergesort-recurrence',
    similarityLabel: 'Merge Sort divide-and-conquer and recurrence derivation',
    marks: 10,
  },
  {
    id: 'demo-2024-10',
    paperId: 'paper-2024',
    paperTitle: 'End Semester Exam 2024',
    year: 2024,
    questionNumber: 'Q10',
    originalText:
      'Write an algorithm to detect a cycle in a singly linked list (Floyd’s algorithm) and also show how to reverse a singly linked list in O(1) extra space.',
    topic: 'Linked Lists',
    chapter: 'Linear Data Structures',
    category: 'Algorithm & Design',
    confidence: 0.95,
    similarityGroupId: 'reverse-linked-list',
    similarityLabel: 'Reversing a singly linked list',
    marks: 8,
  },
  {
    id: 'demo-2024-11',
    paperId: 'paper-2024',
    paperTitle: 'End Semester Exam 2024',
    year: 2024,
    questionNumber: 'Q11',
    originalText:
      'Convert the infix expression (P + Q) * (R - S) / T ^ U into postfix form using a stack and explain operator precedence and associativity handling.',
    topic: 'Stacks & Expression Evaluation',
    chapter: 'Linear Data Structures',
    category: 'Numerical',
    confidence: 0.96,
    similarityGroupId: 'infix-to-postfix',
    similarityLabel: 'Infix to postfix conversion using a stack',
    marks: 6,
  },
  {
    id: 'demo-2024-12',
    paperId: 'paper-2024',
    paperTitle: 'End Semester Exam 2024',
    year: 2024,
    questionNumber: 'Q12',
    originalText:
      'Explain double hashing, quadratic probing, and separate chaining. Insert keys 18, 41, 22, 44, 59, 32, 31 into a table of size 13 using double hashing.',
    topic: 'Collision Resolution',
    chapter: 'Hashing',
    category: 'Numerical',
    confidence: 0.96,
    similarityGroupId: 'hash-collision-methods',
    similarityLabel: 'Hash table collision resolution and clustering',
    marks: 8,
  },
];

const demoPapers: PaperSummary[] = [
  {
    id: 'paper-2021',
    title: 'End Semester Exam 2021',
    year: 2021,
    sourceType: 'pdf',
    fileName: 'CS201_DSA_2021_Demo.pdf',
    questionCount: demoQuestions.filter((q) => q.paperId === 'paper-2021').length,
    characterCount: 1580,
  },
  {
    id: 'paper-2022',
    title: 'End Semester Exam 2022',
    year: 2022,
    sourceType: 'pdf',
    fileName: 'CS201_DSA_2022_Demo.pdf',
    questionCount: demoQuestions.filter((q) => q.paperId === 'paper-2022').length,
    characterCount: 1790,
  },
  {
    id: 'paper-2023',
    title: 'End Semester Exam 2023',
    year: 2023,
    sourceType: 'pdf',
    fileName: 'CS201_DSA_2023_Demo.pdf',
    questionCount: demoQuestions.filter((q) => q.paperId === 'paper-2023').length,
    characterCount: 1840,
  },
  {
    id: 'paper-2024',
    title: 'End Semester Exam 2024',
    year: 2024,
    sourceType: 'pdf',
    fileName: 'CS201_DSA_2024_Demo.pdf',
    questionCount: demoQuestions.filter((q) => q.paperId === 'paper-2024').length,
    characterCount: 2010,
  },
];

const demoMetrics = computeAnalysisMetrics(demoQuestions, demoPapers);

const topicCount = (name: string) =>
  demoMetrics.topicStats.find((t) => t.topic === name)?.count ?? 0;
const topicYears = (name: string) =>
  demoMetrics.topicStats.find((t) => t.topic === name)?.years ?? [];
const chapterShare = (name: string) =>
  demoMetrics.chapterStats.find((c) => c.chapter === name)?.percentage ?? 0;
const groupCount = (id: string) =>
  demoMetrics.similarityGroups.find((g) => g.groupId === id)?.count ?? 0;

export const DEMO_ANALYSIS_RECORD: AnalysisRecord = {
  id: 'demo-cs201-dsa',
  subject: 'Data Structures & Algorithms (CS201)',
  createdAt: '2025-02-14T09:30:00.000Z',
  isDemo: true,
  papers: demoPapers,
  questions: demoQuestions,
  duplicatesRemoved: 0,
  insights: {
    executiveSummary: `Across ${demoMetrics.totalPapers} sample examination papers (${demoMetrics.yearRangeLabel}) totaling ${demoMetrics.totalQuestions} unique questions and ${demoMetrics.uniqueTopics} topics, non-linear data structures dominate historical coverage. Trees & Heaps and Graphs together account for over half of all recorded questions, with five core topics appearing in every single paper.`,
    methodologyNote:
      'All counts, percentages, and year-over-year comparisons in this demonstration dataset are computed deterministically from the 44 labeled sample questions. These findings describe historical paper composition only and do not predict future examination questions.',
    mostFrequentTopics: [
      {
        topic: 'Binary Search Trees',
        historicalCount: topicCount('Binary Search Trees'),
        observation:
          'Recorded the highest overall question count, appearing every year with two separate questions in 2023 covering traversal reconstruction and BST operations.',
      },
      {
        topic: 'AVL Trees & Rotations',
        historicalCount: topicCount('AVL Trees & Rotations'),
        observation:
          'Appeared once in every paper, shifting from conceptual rotation explanations in 2021 toward step-by-step insertion traces in 2022–2024.',
      },
      {
        topic: 'Shortest Path Algorithms',
        historicalCount: topicCount('Shortest Path Algorithms'),
        observation:
          'Consistently focused on tracing Dijkstra’s algorithm on weighted directed graphs, occasionally paired with edge-case comparisons such as negative weights.',
      },
      {
        topic: 'Graph Traversals (BFS & DFS)',
        historicalCount: topicCount('Graph Traversals (BFS & DFS)'),
        observation:
          'Tested annually across comparisons, explicit stack tracing, shortest paths in unweighted graphs, and cycle detection.',
      },
      {
        topic: 'Quick Sort & Merge Sort',
        historicalCount: topicCount('Quick Sort & Merge Sort'),
        observation:
          'Alternated between Quick Sort partitioning and Merge Sort recurrence derivations, frequently requiring complexity analysis.',
      },
    ],
    consistentTopics: [
      {
        topic: 'Binary Search Trees',
        years: topicYears('Binary Search Trees'),
        explanation: 'Present in all four papers; emphasizes tree construction, deletion of two-child nodes, and inorder successors.',
      },
      {
        topic: 'AVL Trees & Rotations',
        years: topicYears('AVL Trees & Rotations'),
        explanation: 'Present in all four papers; consistently asks candidates to show balance factors and identify LL, RR, LR, or RL rotations.',
      },
      {
        topic: 'Shortest Path Algorithms',
        years: topicYears('Shortest Path Algorithms'),
        explanation: 'Present in all four papers; centers heavily on step-by-step distance table tracing.',
      },
      {
        topic: 'Linked Lists',
        years: topicYears('Linked Lists'),
        explanation: 'Appeared in 3 of 4 papers, spanning iterative reversal, variant comparisons, and cycle detection.',
      },
    ],
    highAttentionChapters: [
      {
        chapter: 'Trees & Heaps',
        sharePercent: chapterShare('Trees & Heaps'),
        explanation:
          'Largest chapter by question volume, driven by repeated assessment of BSTs, AVL balancing, and heap-based algorithms.',
      },
      {
        chapter: 'Graphs',
        sharePercent: chapterShare('Graphs'),
        explanation:
          'Second-largest chapter, expanding slightly in 2024 with the introduction of topological sorting alongside shortest paths, MSTs, and traversals.',
      },
      {
        chapter: 'Linear Data Structures',
        sharePercent: chapterShare('Linear Data Structures'),
        explanation:
          'Steady foundational share covering stacks, linked lists, and earlier-year queue and sparse matrix topics.',
      },
    ],
    repeatedPatterns: [
      {
        pattern: 'BST construction and node deletion algorithm',
        occurrences: groupCount('bst-construct-delete'),
        explanation:
          'Students are repeatedly asked to build a BST from a key sequence and handle all deletion cases, especially two-child nodes.',
      },
      {
        pattern: 'AVL tree rotations and balance factor maintenance',
        occurrences: groupCount('avl-rotations-insert'),
        explanation:
          'Every paper tests inserting a sequence of integers into an empty AVL tree while annotating every rotation.',
      },
      {
        pattern: 'Dijkstra’s shortest path trace and complexity',
        occurrences: groupCount('dijkstra-shortest-path'),
        explanation:
          'A recurring 10-mark problem format requiring tabular tracing of tentative distances from a specified source vertex.',
      },
      {
        pattern: 'Hash table collision resolution and clustering',
        occurrences: groupCount('hash-collision-methods'),
        explanation:
          'Repeatedly pairs key-insertion tracing under probing/chaining with comparisons of probe counts or clustering.',
      },
    ],
    revisionPriorities: [
      {
        priority: 'High',
        area: 'BST Deletion, AVL Rotations & Dijkstra’s Trace',
        rationale:
          'These three problem patterns appeared in every examined paper and carry substantial historical weight (typically 8–10 marks each).',
      },
      {
        priority: 'High',
        area: 'BFS/DFS Traversals, MSTs & Divide-and-Conquer Sorting',
        rationale:
          'Frequently assessed through algorithmic tracing and comparison tables; practicing recurrence proofs and cycle detection covers multiple formats.',
      },
      {
        priority: 'Medium',
        area: 'Stacks, Linked Lists & Hashing Collision Resolution',
        rationale:
          'Regularly tested in 3 of 4 papers; reliable procedural exercises such as infix-to-postfix conversion and probing tables.',
      },
      {
        priority: 'Foundational',
        area: 'Asymptotic Notation, Newly Added & Less Recent Topics',
        rationale:
          'Topics like Tries and Topological Sorting appeared for the first time in 2024, while Circular Queues, B-Trees, and Sparse Matrices were absent recently and remain part of the broader syllabus.',
      },
    ],
    historicalVsProbabilityNote:
      'Historical frequency measures how often a topic appeared in the specific past papers provided — it is NOT a guarantee or probability forecast of what will appear on an upcoming exam. Examiners routinely rotate syllabus areas, introduce newly emphasized topics (such as Tries and Topological Sorting in 2024), or revisit topics absent in recent years (such as B-Trees or Circular Queues). Use these counts to prioritize revision time alongside your complete official syllabus.',
  },
};

export interface SamplePaperTemplate {
  id: string;
  label: string;
  subject: string;
  year: number;
  title: string;
  text: string;
}

export const SAMPLE_PAPER_TEMPLATES: SamplePaperTemplate[] = [
  {
    id: 'tpl-dbms-2023',
    label: 'DBMS 2023',
    subject: 'Database Management Systems',
    year: 2023,
    title: 'End Semester Exam 2023',
    text: `Q1. Explain the three-schema architecture of a DBMS and discuss logical and physical data independence. (10 marks)
Q2. Define functional dependency. Normalize a given unnormalized relation into 1NF, 2NF, and 3NF with an example. (10 marks)
Q3. Compare 3NF and BCNF. Give an example of a relation that is in 3NF but not in BCNF. (8 marks)
Q4. What are ACID properties of a transaction? Explain the transaction state transition diagram. (8 marks)
Q5. Explain conflict serializability and view serializability. Test whether the given schedule is conflict serializable using a precedence graph. (10 marks)
Q6. Describe Two-Phase Locking (2PL) protocol and differentiate between strict 2PL and rigorous 2PL. (8 marks)
Q7. Compare primary indexing, secondary indexing, and clustered indexing with suitable diagrams. (6 marks)
Q8. Write relational algebra and SQL queries to find employees earning above their department average salary. (10 marks)`,
  },
  {
    id: 'tpl-dbms-2024',
    label: 'DBMS 2024',
    subject: 'Database Management Systems',
    year: 2024,
    title: 'End Semester Exam 2024',
    text: `1. What is normalization? Explain 1NF, 2NF, 3NF, and BCNF with suitable examples and identify anomalies removed at each step. [10M]
2. Explain the ACID properties of database transactions and illustrate how atomicity and durability are enforced during recovery. [8M]
3. Construct a precedence graph to determine whether schedule S is conflict serializable. Explain how deadlocks are handled in 2PL. [10M]
4. Design an ER diagram for a University Course Registration System showing cardinalities, weak entities, and participation constraints. [10M]
5. Explain B+ tree indexing and trace inserting keys 5, 15, 25, 35, 45 into a B+ tree of order 3. [8M]
6. Differentiate between inner join, left outer join, right outer join, and full outer join with SQL examples. [6M]
7. What is NoSQL? Compare document stores and relational databases in terms of schema flexibility and horizontal scaling. [8M]
8. Explain the difference between logical data independence and physical data independence using the three-level DBMS architecture. [8M]`,
  },
  {
    id: 'tpl-os-2024',
    label: 'Operating Systems 2024',
    subject: 'Operating Systems',
    year: 2024,
    title: 'End Semester Exam 2024',
    text: `Q1. Compare preemptive and non-preemptive CPU scheduling. Calculate average waiting time for FCFS, SJF, and Round Robin (quantum = 3) for the given processes. (10 marks)
Q2. State the four necessary conditions for a deadlock. Apply Banker's algorithm to verify if the system is in a safe state. (10 marks)
Q3. Explain the Producer-Consumer problem and provide a synchronized solution using semaphores. (8 marks)
Q4. Differentiate between paging and segmentation. Explain how a Translation Lookaside Buffer (TLB) reduces effective memory access time. (10 marks)
Q5. Given the page reference string 7, 0, 1, 2, 0, 3, 0, 4, 2, 3, compute page faults using FIFO, LRU, and Optimal replacement with 3 frames. (10 marks)
Q6. Explain Belady's anomaly and discuss why LRU does not suffer from it. (6 marks)
Q7. Compare contiguous, linked, and indexed file allocation methods with advantages and disadvantages. (8 marks)`,
  },
];
