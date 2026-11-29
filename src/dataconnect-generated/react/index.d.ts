import { CreateCategoryData, CreateArticleData, CreateArticleVariables, CreateLessonData, CreateLessonVariables, CreateExerciseData, CreateExerciseVariables, CreateProgressData, CreateProgressVariables, UpdateCategoryData, UpdateCategoryVariables, UpdateArticleData, UpdateArticleVariables, UpdateLessonData, UpdateLessonVariables, UpdateExerciseData, UpdateExerciseVariables, UpdateProgressData, UpdateProgressVariables, DeleteCategoryData, DeleteCategoryVariables, DeleteArticleData, DeleteArticleVariables, DeleteLessonData, DeleteLessonVariables, DeleteExerciseData, DeleteExerciseVariables, DeleteProgressData, DeleteProgressVariables, GetCategoryData, GetCategoryVariables, ListArticlesData, ListLessonsData, ListExercisesData, ListExercisesVariables, MyProgressData } from '../';
import { UseDataConnectQueryResult, useDataConnectQueryOptions, UseDataConnectMutationResult, useDataConnectMutationOptions} from '@tanstack-query-firebase/react/data-connect';
import { UseQueryResult, UseMutationResult} from '@tanstack/react-query';
import { DataConnect } from 'firebase/data-connect';
import { FirebaseError } from 'firebase/app';


export function useCreateCategory(options?: useDataConnectMutationOptions<CreateCategoryData, FirebaseError, void>): UseDataConnectMutationResult<CreateCategoryData, undefined>;
export function useCreateCategory(dc: DataConnect, options?: useDataConnectMutationOptions<CreateCategoryData, FirebaseError, void>): UseDataConnectMutationResult<CreateCategoryData, undefined>;

export function useCreateArticle(options?: useDataConnectMutationOptions<CreateArticleData, FirebaseError, CreateArticleVariables>): UseDataConnectMutationResult<CreateArticleData, CreateArticleVariables>;
export function useCreateArticle(dc: DataConnect, options?: useDataConnectMutationOptions<CreateArticleData, FirebaseError, CreateArticleVariables>): UseDataConnectMutationResult<CreateArticleData, CreateArticleVariables>;

export function useCreateLesson(options?: useDataConnectMutationOptions<CreateLessonData, FirebaseError, CreateLessonVariables>): UseDataConnectMutationResult<CreateLessonData, CreateLessonVariables>;
export function useCreateLesson(dc: DataConnect, options?: useDataConnectMutationOptions<CreateLessonData, FirebaseError, CreateLessonVariables>): UseDataConnectMutationResult<CreateLessonData, CreateLessonVariables>;

export function useCreateExercise(options?: useDataConnectMutationOptions<CreateExerciseData, FirebaseError, CreateExerciseVariables>): UseDataConnectMutationResult<CreateExerciseData, CreateExerciseVariables>;
export function useCreateExercise(dc: DataConnect, options?: useDataConnectMutationOptions<CreateExerciseData, FirebaseError, CreateExerciseVariables>): UseDataConnectMutationResult<CreateExerciseData, CreateExerciseVariables>;

export function useCreateProgress(options?: useDataConnectMutationOptions<CreateProgressData, FirebaseError, CreateProgressVariables>): UseDataConnectMutationResult<CreateProgressData, CreateProgressVariables>;
export function useCreateProgress(dc: DataConnect, options?: useDataConnectMutationOptions<CreateProgressData, FirebaseError, CreateProgressVariables>): UseDataConnectMutationResult<CreateProgressData, CreateProgressVariables>;

export function useUpdateCategory(options?: useDataConnectMutationOptions<UpdateCategoryData, FirebaseError, UpdateCategoryVariables>): UseDataConnectMutationResult<UpdateCategoryData, UpdateCategoryVariables>;
export function useUpdateCategory(dc: DataConnect, options?: useDataConnectMutationOptions<UpdateCategoryData, FirebaseError, UpdateCategoryVariables>): UseDataConnectMutationResult<UpdateCategoryData, UpdateCategoryVariables>;

export function useUpdateArticle(options?: useDataConnectMutationOptions<UpdateArticleData, FirebaseError, UpdateArticleVariables>): UseDataConnectMutationResult<UpdateArticleData, UpdateArticleVariables>;
export function useUpdateArticle(dc: DataConnect, options?: useDataConnectMutationOptions<UpdateArticleData, FirebaseError, UpdateArticleVariables>): UseDataConnectMutationResult<UpdateArticleData, UpdateArticleVariables>;

export function useUpdateLesson(options?: useDataConnectMutationOptions<UpdateLessonData, FirebaseError, UpdateLessonVariables>): UseDataConnectMutationResult<UpdateLessonData, UpdateLessonVariables>;
export function useUpdateLesson(dc: DataConnect, options?: useDataConnectMutationOptions<UpdateLessonData, FirebaseError, UpdateLessonVariables>): UseDataConnectMutationResult<UpdateLessonData, UpdateLessonVariables>;

export function useUpdateExercise(options?: useDataConnectMutationOptions<UpdateExerciseData, FirebaseError, UpdateExerciseVariables>): UseDataConnectMutationResult<UpdateExerciseData, UpdateExerciseVariables>;
export function useUpdateExercise(dc: DataConnect, options?: useDataConnectMutationOptions<UpdateExerciseData, FirebaseError, UpdateExerciseVariables>): UseDataConnectMutationResult<UpdateExerciseData, UpdateExerciseVariables>;

export function useUpdateProgress(options?: useDataConnectMutationOptions<UpdateProgressData, FirebaseError, UpdateProgressVariables>): UseDataConnectMutationResult<UpdateProgressData, UpdateProgressVariables>;
export function useUpdateProgress(dc: DataConnect, options?: useDataConnectMutationOptions<UpdateProgressData, FirebaseError, UpdateProgressVariables>): UseDataConnectMutationResult<UpdateProgressData, UpdateProgressVariables>;

export function useDeleteCategory(options?: useDataConnectMutationOptions<DeleteCategoryData, FirebaseError, DeleteCategoryVariables>): UseDataConnectMutationResult<DeleteCategoryData, DeleteCategoryVariables>;
export function useDeleteCategory(dc: DataConnect, options?: useDataConnectMutationOptions<DeleteCategoryData, FirebaseError, DeleteCategoryVariables>): UseDataConnectMutationResult<DeleteCategoryData, DeleteCategoryVariables>;

export function useDeleteArticle(options?: useDataConnectMutationOptions<DeleteArticleData, FirebaseError, DeleteArticleVariables>): UseDataConnectMutationResult<DeleteArticleData, DeleteArticleVariables>;
export function useDeleteArticle(dc: DataConnect, options?: useDataConnectMutationOptions<DeleteArticleData, FirebaseError, DeleteArticleVariables>): UseDataConnectMutationResult<DeleteArticleData, DeleteArticleVariables>;

export function useDeleteLesson(options?: useDataConnectMutationOptions<DeleteLessonData, FirebaseError, DeleteLessonVariables>): UseDataConnectMutationResult<DeleteLessonData, DeleteLessonVariables>;
export function useDeleteLesson(dc: DataConnect, options?: useDataConnectMutationOptions<DeleteLessonData, FirebaseError, DeleteLessonVariables>): UseDataConnectMutationResult<DeleteLessonData, DeleteLessonVariables>;

export function useDeleteExercise(options?: useDataConnectMutationOptions<DeleteExerciseData, FirebaseError, DeleteExerciseVariables>): UseDataConnectMutationResult<DeleteExerciseData, DeleteExerciseVariables>;
export function useDeleteExercise(dc: DataConnect, options?: useDataConnectMutationOptions<DeleteExerciseData, FirebaseError, DeleteExerciseVariables>): UseDataConnectMutationResult<DeleteExerciseData, DeleteExerciseVariables>;

export function useDeleteProgress(options?: useDataConnectMutationOptions<DeleteProgressData, FirebaseError, DeleteProgressVariables>): UseDataConnectMutationResult<DeleteProgressData, DeleteProgressVariables>;
export function useDeleteProgress(dc: DataConnect, options?: useDataConnectMutationOptions<DeleteProgressData, FirebaseError, DeleteProgressVariables>): UseDataConnectMutationResult<DeleteProgressData, DeleteProgressVariables>;

export function useGetCategory(vars: GetCategoryVariables, options?: useDataConnectQueryOptions<GetCategoryData>): UseDataConnectQueryResult<GetCategoryData, GetCategoryVariables>;
export function useGetCategory(dc: DataConnect, vars: GetCategoryVariables, options?: useDataConnectQueryOptions<GetCategoryData>): UseDataConnectQueryResult<GetCategoryData, GetCategoryVariables>;

export function useListArticles(options?: useDataConnectQueryOptions<ListArticlesData>): UseDataConnectQueryResult<ListArticlesData, undefined>;
export function useListArticles(dc: DataConnect, options?: useDataConnectQueryOptions<ListArticlesData>): UseDataConnectQueryResult<ListArticlesData, undefined>;

export function useListLessons(options?: useDataConnectQueryOptions<ListLessonsData>): UseDataConnectQueryResult<ListLessonsData, undefined>;
export function useListLessons(dc: DataConnect, options?: useDataConnectQueryOptions<ListLessonsData>): UseDataConnectQueryResult<ListLessonsData, undefined>;

export function useListExercises(vars: ListExercisesVariables, options?: useDataConnectQueryOptions<ListExercisesData>): UseDataConnectQueryResult<ListExercisesData, ListExercisesVariables>;
export function useListExercises(dc: DataConnect, vars: ListExercisesVariables, options?: useDataConnectQueryOptions<ListExercisesData>): UseDataConnectQueryResult<ListExercisesData, ListExercisesVariables>;

export function useMyProgress(options?: useDataConnectQueryOptions<MyProgressData>): UseDataConnectQueryResult<MyProgressData, undefined>;
export function useMyProgress(dc: DataConnect, options?: useDataConnectQueryOptions<MyProgressData>): UseDataConnectQueryResult<MyProgressData, undefined>;
