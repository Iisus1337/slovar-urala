# Basic Usage

Always prioritize using a supported framework over using the generated SDK
directly. Supported frameworks simplify the developer experience and help ensure
best practices are followed.




### React
For each operation, there is a wrapper hook that can be used to call the operation.

Here are all of the hooks that get generated:
```ts
import { useCreateCategory, useCreateArticle, useCreateLesson, useCreateExercise, useCreateProgress, useUpdateCategory, useUpdateArticle, useUpdateLesson, useUpdateExercise, useUpdateProgress } from '@dataconnect/generated/react';
// The types of these hooks are available in react/index.d.ts

const { data, isPending, isSuccess, isError, error } = useCreateCategory();

const { data, isPending, isSuccess, isError, error } = useCreateArticle(createArticleVars);

const { data, isPending, isSuccess, isError, error } = useCreateLesson(createLessonVars);

const { data, isPending, isSuccess, isError, error } = useCreateExercise(createExerciseVars);

const { data, isPending, isSuccess, isError, error } = useCreateProgress(createProgressVars);

const { data, isPending, isSuccess, isError, error } = useUpdateCategory(updateCategoryVars);

const { data, isPending, isSuccess, isError, error } = useUpdateArticle(updateArticleVars);

const { data, isPending, isSuccess, isError, error } = useUpdateLesson(updateLessonVars);

const { data, isPending, isSuccess, isError, error } = useUpdateExercise(updateExerciseVars);

const { data, isPending, isSuccess, isError, error } = useUpdateProgress(updateProgressVars);

```

Here's an example from a different generated SDK:

```ts
import { useListAllMovies } from '@dataconnect/generated/react';

function MyComponent() {
  const { isLoading, data, error } = useListAllMovies();
  if(isLoading) {
    return <div>Loading...</div>
  }
  if(error) {
    return <div> An Error Occurred: {error} </div>
  }
}

// App.tsx
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import MyComponent from './my-component';

function App() {
  const queryClient = new QueryClient();
  return <QueryClientProvider client={queryClient}>
    <MyComponent />
  </QueryClientProvider>
}
```



## Advanced Usage
If a user is not using a supported framework, they can use the generated SDK directly.

Here's an example of how to use it with the first 5 operations:

```js
import { createCategory, createArticle, createLesson, createExercise, createProgress, updateCategory, updateArticle, updateLesson, updateExercise, updateProgress } from '@dataconnect/generated';


// Operation CreateCategory: 
const { data } = await CreateCategory(dataConnect);

// Operation CreateArticle:  For variables, look at type CreateArticleVars in ../index.d.ts
const { data } = await CreateArticle(dataConnect, createArticleVars);

// Operation CreateLesson:  For variables, look at type CreateLessonVars in ../index.d.ts
const { data } = await CreateLesson(dataConnect, createLessonVars);

// Operation CreateExercise:  For variables, look at type CreateExerciseVars in ../index.d.ts
const { data } = await CreateExercise(dataConnect, createExerciseVars);

// Operation CreateProgress:  For variables, look at type CreateProgressVars in ../index.d.ts
const { data } = await CreateProgress(dataConnect, createProgressVars);

// Operation UpdateCategory:  For variables, look at type UpdateCategoryVars in ../index.d.ts
const { data } = await UpdateCategory(dataConnect, updateCategoryVars);

// Operation UpdateArticle:  For variables, look at type UpdateArticleVars in ../index.d.ts
const { data } = await UpdateArticle(dataConnect, updateArticleVars);

// Operation UpdateLesson:  For variables, look at type UpdateLessonVars in ../index.d.ts
const { data } = await UpdateLesson(dataConnect, updateLessonVars);

// Operation UpdateExercise:  For variables, look at type UpdateExerciseVars in ../index.d.ts
const { data } = await UpdateExercise(dataConnect, updateExerciseVars);

// Operation UpdateProgress:  For variables, look at type UpdateProgressVars in ../index.d.ts
const { data } = await UpdateProgress(dataConnect, updateProgressVars);


```