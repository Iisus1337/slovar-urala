import { ConnectorConfig, DataConnect, QueryRef, QueryPromise, ExecuteQueryOptions, MutationRef, MutationPromise, DataConnectSettings } from 'firebase/data-connect';

export const connectorConfig: ConnectorConfig;
export const dataConnectSettings: DataConnectSettings;

export type TimestampString = string;
export type UUIDString = string;
export type Int64String = string;
export type DateString = string;




export interface Article_Key {
  id: UUIDString;
  __typename?: 'Article_Key';
}

export interface Category_Key {
  id: UUIDString;
  __typename?: 'Category_Key';
}

export interface CreateArticleData {
  article_insert: Article_Key;
}

export interface CreateArticleVariables {
  categoryId: UUIDString;
  title: string;
  content: string;
  audio: string;
  image: string;
}

export interface CreateCategoryData {
  category_insert: Category_Key;
}

export interface CreateExerciseData {
  exercise_insert: Exercise_Key;
}

export interface CreateExerciseVariables {
  lessonId: UUIDString;
  question: string;
  answer: string;
  type: string;
}

export interface CreateLessonData {
  lesson_insert: Lesson_Key;
}

export interface CreateLessonVariables {
  title: string;
  content: string;
  order?: number | null;
}

export interface CreateProgressData {
  userProgress_insert: UserProgress_Key;
}

export interface CreateProgressVariables {
  lessonId: UUIDString;
  score?: number | null;
}

export interface DeleteArticleData {
  article_delete?: Article_Key | null;
}

export interface DeleteArticleVariables {
  id: UUIDString;
}

export interface DeleteCategoryData {
  category_delete?: Category_Key | null;
}

export interface DeleteCategoryVariables {
  id: UUIDString;
}

export interface DeleteExerciseData {
  exercise_delete?: Exercise_Key | null;
}

export interface DeleteExerciseVariables {
  id: UUIDString;
}

export interface DeleteLessonData {
  lesson_delete?: Lesson_Key | null;
}

export interface DeleteLessonVariables {
  id: UUIDString;
}

export interface DeleteProgressData {
  userProgress_delete?: UserProgress_Key | null;
}

export interface DeleteProgressVariables {
  id: UUIDString;
}

export interface Exercise_Key {
  id: UUIDString;
  __typename?: 'Exercise_Key';
}

export interface GetCategoryData {
  category?: {
    name: string;
    description?: string | null;
  };
}

export interface GetCategoryVariables {
  id: UUIDString;
}

export interface Lesson_Key {
  id: UUIDString;
  __typename?: 'Lesson_Key';
}

export interface ListArticlesData {
  articles: ({
    title: string;
    content: string;
  })[];
}

export interface ListExercisesData {
  exercises: ({
    question: string;
    correctAnswer: string;
  })[];
}

export interface ListExercisesVariables {
  lessonId: UUIDString;
}

export interface ListLessonsData {
  lessons: ({
    title: string;
    content: string;
  })[];
}

export interface MyProgressData {
  userProgresses: ({
    score?: number | null;
    isCompleted: boolean;
    lesson: {
      title: string;
    };
  })[];
}

export interface UpdateArticleData {
  article_update?: Article_Key | null;
}

export interface UpdateArticleVariables {
  id: UUIDString;
  title: string;
}

export interface UpdateCategoryData {
  category_update?: Category_Key | null;
}

export interface UpdateCategoryVariables {
  id: UUIDString;
  name: string;
}

export interface UpdateExerciseData {
  exercise_update?: Exercise_Key | null;
}

export interface UpdateExerciseVariables {
  id: UUIDString;
  question: string;
}

export interface UpdateLessonData {
  lesson_update?: Lesson_Key | null;
}

export interface UpdateLessonVariables {
  id: UUIDString;
  title: string;
}

export interface UpdateProgressData {
  userProgress_update?: UserProgress_Key | null;
}

export interface UpdateProgressVariables {
  id: UUIDString;
  score?: number | null;
}

export interface UserProgress_Key {
  id: UUIDString;
  __typename?: 'UserProgress_Key';
}

interface CreateCategoryRef {
  /* Allow users to create refs without passing in DataConnect */
  (): MutationRef<CreateCategoryData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): MutationRef<CreateCategoryData, undefined>;
  operationName: string;
}
export const createCategoryRef: CreateCategoryRef;

export function createCategory(): MutationPromise<CreateCategoryData, undefined>;
export function createCategory(dc: DataConnect): MutationPromise<CreateCategoryData, undefined>;

interface CreateArticleRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: CreateArticleVariables): MutationRef<CreateArticleData, CreateArticleVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: CreateArticleVariables): MutationRef<CreateArticleData, CreateArticleVariables>;
  operationName: string;
}
export const createArticleRef: CreateArticleRef;

export function createArticle(vars: CreateArticleVariables): MutationPromise<CreateArticleData, CreateArticleVariables>;
export function createArticle(dc: DataConnect, vars: CreateArticleVariables): MutationPromise<CreateArticleData, CreateArticleVariables>;

interface CreateLessonRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: CreateLessonVariables): MutationRef<CreateLessonData, CreateLessonVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: CreateLessonVariables): MutationRef<CreateLessonData, CreateLessonVariables>;
  operationName: string;
}
export const createLessonRef: CreateLessonRef;

export function createLesson(vars: CreateLessonVariables): MutationPromise<CreateLessonData, CreateLessonVariables>;
export function createLesson(dc: DataConnect, vars: CreateLessonVariables): MutationPromise<CreateLessonData, CreateLessonVariables>;

interface CreateExerciseRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: CreateExerciseVariables): MutationRef<CreateExerciseData, CreateExerciseVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: CreateExerciseVariables): MutationRef<CreateExerciseData, CreateExerciseVariables>;
  operationName: string;
}
export const createExerciseRef: CreateExerciseRef;

export function createExercise(vars: CreateExerciseVariables): MutationPromise<CreateExerciseData, CreateExerciseVariables>;
export function createExercise(dc: DataConnect, vars: CreateExerciseVariables): MutationPromise<CreateExerciseData, CreateExerciseVariables>;

interface CreateProgressRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: CreateProgressVariables): MutationRef<CreateProgressData, CreateProgressVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: CreateProgressVariables): MutationRef<CreateProgressData, CreateProgressVariables>;
  operationName: string;
}
export const createProgressRef: CreateProgressRef;

export function createProgress(vars: CreateProgressVariables): MutationPromise<CreateProgressData, CreateProgressVariables>;
export function createProgress(dc: DataConnect, vars: CreateProgressVariables): MutationPromise<CreateProgressData, CreateProgressVariables>;

interface UpdateCategoryRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: UpdateCategoryVariables): MutationRef<UpdateCategoryData, UpdateCategoryVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: UpdateCategoryVariables): MutationRef<UpdateCategoryData, UpdateCategoryVariables>;
  operationName: string;
}
export const updateCategoryRef: UpdateCategoryRef;

export function updateCategory(vars: UpdateCategoryVariables): MutationPromise<UpdateCategoryData, UpdateCategoryVariables>;
export function updateCategory(dc: DataConnect, vars: UpdateCategoryVariables): MutationPromise<UpdateCategoryData, UpdateCategoryVariables>;

interface UpdateArticleRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: UpdateArticleVariables): MutationRef<UpdateArticleData, UpdateArticleVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: UpdateArticleVariables): MutationRef<UpdateArticleData, UpdateArticleVariables>;
  operationName: string;
}
export const updateArticleRef: UpdateArticleRef;

export function updateArticle(vars: UpdateArticleVariables): MutationPromise<UpdateArticleData, UpdateArticleVariables>;
export function updateArticle(dc: DataConnect, vars: UpdateArticleVariables): MutationPromise<UpdateArticleData, UpdateArticleVariables>;

interface UpdateLessonRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: UpdateLessonVariables): MutationRef<UpdateLessonData, UpdateLessonVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: UpdateLessonVariables): MutationRef<UpdateLessonData, UpdateLessonVariables>;
  operationName: string;
}
export const updateLessonRef: UpdateLessonRef;

export function updateLesson(vars: UpdateLessonVariables): MutationPromise<UpdateLessonData, UpdateLessonVariables>;
export function updateLesson(dc: DataConnect, vars: UpdateLessonVariables): MutationPromise<UpdateLessonData, UpdateLessonVariables>;

interface UpdateExerciseRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: UpdateExerciseVariables): MutationRef<UpdateExerciseData, UpdateExerciseVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: UpdateExerciseVariables): MutationRef<UpdateExerciseData, UpdateExerciseVariables>;
  operationName: string;
}
export const updateExerciseRef: UpdateExerciseRef;

export function updateExercise(vars: UpdateExerciseVariables): MutationPromise<UpdateExerciseData, UpdateExerciseVariables>;
export function updateExercise(dc: DataConnect, vars: UpdateExerciseVariables): MutationPromise<UpdateExerciseData, UpdateExerciseVariables>;

interface UpdateProgressRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: UpdateProgressVariables): MutationRef<UpdateProgressData, UpdateProgressVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: UpdateProgressVariables): MutationRef<UpdateProgressData, UpdateProgressVariables>;
  operationName: string;
}
export const updateProgressRef: UpdateProgressRef;

export function updateProgress(vars: UpdateProgressVariables): MutationPromise<UpdateProgressData, UpdateProgressVariables>;
export function updateProgress(dc: DataConnect, vars: UpdateProgressVariables): MutationPromise<UpdateProgressData, UpdateProgressVariables>;

interface DeleteCategoryRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: DeleteCategoryVariables): MutationRef<DeleteCategoryData, DeleteCategoryVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: DeleteCategoryVariables): MutationRef<DeleteCategoryData, DeleteCategoryVariables>;
  operationName: string;
}
export const deleteCategoryRef: DeleteCategoryRef;

export function deleteCategory(vars: DeleteCategoryVariables): MutationPromise<DeleteCategoryData, DeleteCategoryVariables>;
export function deleteCategory(dc: DataConnect, vars: DeleteCategoryVariables): MutationPromise<DeleteCategoryData, DeleteCategoryVariables>;

interface DeleteArticleRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: DeleteArticleVariables): MutationRef<DeleteArticleData, DeleteArticleVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: DeleteArticleVariables): MutationRef<DeleteArticleData, DeleteArticleVariables>;
  operationName: string;
}
export const deleteArticleRef: DeleteArticleRef;

export function deleteArticle(vars: DeleteArticleVariables): MutationPromise<DeleteArticleData, DeleteArticleVariables>;
export function deleteArticle(dc: DataConnect, vars: DeleteArticleVariables): MutationPromise<DeleteArticleData, DeleteArticleVariables>;

interface DeleteLessonRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: DeleteLessonVariables): MutationRef<DeleteLessonData, DeleteLessonVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: DeleteLessonVariables): MutationRef<DeleteLessonData, DeleteLessonVariables>;
  operationName: string;
}
export const deleteLessonRef: DeleteLessonRef;

export function deleteLesson(vars: DeleteLessonVariables): MutationPromise<DeleteLessonData, DeleteLessonVariables>;
export function deleteLesson(dc: DataConnect, vars: DeleteLessonVariables): MutationPromise<DeleteLessonData, DeleteLessonVariables>;

interface DeleteExerciseRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: DeleteExerciseVariables): MutationRef<DeleteExerciseData, DeleteExerciseVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: DeleteExerciseVariables): MutationRef<DeleteExerciseData, DeleteExerciseVariables>;
  operationName: string;
}
export const deleteExerciseRef: DeleteExerciseRef;

export function deleteExercise(vars: DeleteExerciseVariables): MutationPromise<DeleteExerciseData, DeleteExerciseVariables>;
export function deleteExercise(dc: DataConnect, vars: DeleteExerciseVariables): MutationPromise<DeleteExerciseData, DeleteExerciseVariables>;

interface DeleteProgressRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: DeleteProgressVariables): MutationRef<DeleteProgressData, DeleteProgressVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: DeleteProgressVariables): MutationRef<DeleteProgressData, DeleteProgressVariables>;
  operationName: string;
}
export const deleteProgressRef: DeleteProgressRef;

export function deleteProgress(vars: DeleteProgressVariables): MutationPromise<DeleteProgressData, DeleteProgressVariables>;
export function deleteProgress(dc: DataConnect, vars: DeleteProgressVariables): MutationPromise<DeleteProgressData, DeleteProgressVariables>;

interface GetCategoryRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: GetCategoryVariables): QueryRef<GetCategoryData, GetCategoryVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: GetCategoryVariables): QueryRef<GetCategoryData, GetCategoryVariables>;
  operationName: string;
}
export const getCategoryRef: GetCategoryRef;

export function getCategory(vars: GetCategoryVariables, options?: ExecuteQueryOptions): QueryPromise<GetCategoryData, GetCategoryVariables>;
export function getCategory(dc: DataConnect, vars: GetCategoryVariables, options?: ExecuteQueryOptions): QueryPromise<GetCategoryData, GetCategoryVariables>;

interface ListArticlesRef {
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListArticlesData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): QueryRef<ListArticlesData, undefined>;
  operationName: string;
}
export const listArticlesRef: ListArticlesRef;

export function listArticles(options?: ExecuteQueryOptions): QueryPromise<ListArticlesData, undefined>;
export function listArticles(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<ListArticlesData, undefined>;

interface ListLessonsRef {
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListLessonsData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): QueryRef<ListLessonsData, undefined>;
  operationName: string;
}
export const listLessonsRef: ListLessonsRef;

export function listLessons(options?: ExecuteQueryOptions): QueryPromise<ListLessonsData, undefined>;
export function listLessons(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<ListLessonsData, undefined>;

interface ListExercisesRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: ListExercisesVariables): QueryRef<ListExercisesData, ListExercisesVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: ListExercisesVariables): QueryRef<ListExercisesData, ListExercisesVariables>;
  operationName: string;
}
export const listExercisesRef: ListExercisesRef;

export function listExercises(vars: ListExercisesVariables, options?: ExecuteQueryOptions): QueryPromise<ListExercisesData, ListExercisesVariables>;
export function listExercises(dc: DataConnect, vars: ListExercisesVariables, options?: ExecuteQueryOptions): QueryPromise<ListExercisesData, ListExercisesVariables>;

interface MyProgressRef {
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<MyProgressData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): QueryRef<MyProgressData, undefined>;
  operationName: string;
}
export const myProgressRef: MyProgressRef;

export function myProgress(options?: ExecuteQueryOptions): QueryPromise<MyProgressData, undefined>;
export function myProgress(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<MyProgressData, undefined>;

