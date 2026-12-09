import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { apiRequest } from '../../api/client';
import { Pager, RequestStatus, useWorkspaceRequest } from './workspaceData';

export default function RecipesPage() {
  const [params,setParams] = useSearchParams();
  const recipeId=params.get('recipeId'), datasetId=params.get('datasetId');
  const [page,setPage]=useState(1), [datasetPage,setDatasetPage]=useState(1);
  const [busy,setBusy]=useState(false), [error,setError]=useState('');
  const navigate=useNavigate();
  const recipes=useWorkspaceRequest('/evaluation/recipes?page='+page);
  const datasets=useWorkspaceRequest(recipeId ? '/datasets?view=names&limit=12&page='+datasetPage : null);
  const check=useWorkspaceRequest(recipeId && datasetId ? '/evaluation/recipes/'+encodeURIComponent(recipeId)+'/check/'+encodeURIComponent(datasetId) : null);
  const result=check.data?.data;
  async function run() {
    setBusy(true); setError('');
    try {
      const response=await apiRequest('/evaluation/tstr',{method:'POST',body:JSON.stringify({recipeId,datasetId})});
      navigate('/reports?reportId='+response.data.reportId);
    } catch(e) { setError(e.message); } finally { setBusy(false); }
  }
  return <section className="work-ledger"><h1>Experiment recipes</h1>
    <p>Repeat a saved benchmark on another dataset using the same generator, estimator and holdout settings.</p>
    <Link to="/reports">Save a recipe from a report ↗</Link>
    <RequestStatus request={recipes} label="recipes"/>
    {recipes.data && <section className="ledger-detail"><h2>Choose a recipe</h2>
      {!recipes.data.data.length && <p>Your saved recipes will appear here.</p>}
      <div className="ledger-tools">{recipes.data.data.map(r=><button key={r._id} disabled={busy} aria-pressed={recipeId===r._id}
        onClick={()=>{setParams({recipeId:r._id});setError('');}}>{r.name} · {r.settings.algorithm} · seed {r.settings.seed}</button>)}</div>
      <Pager page={page} pages={recipes.data.pages} setPage={setPage}/></section>}
    {recipeId && <section className="ledger-detail"><h2>Choose a dataset</h2><RequestStatus request={datasets} label="datasets"/>
      {datasets.data && <><div className="ledger-tools">{datasets.data.data.map(d=><button disabled={busy} key={d._id} aria-pressed={datasetId===d._id}
        onClick={()=>{setParams({recipeId,datasetId:d._id});setError('');}}>{d.name}</button>)}</div>
        {!datasets.data.total && <Link to="/datasets">Upload a dataset</Link>}
        <Pager page={datasetPage} pages={datasets.data.pages} setPage={setDatasetPage}/></>}</section>}
    <RequestStatus request={check} label="schema check"/>
    {result && <section className="ledger-detail"><h2>{result.recipe} · {result.dataset}</h2>
      <p>Target {result.settings.targetCol} · {result.settings.modelType} · {result.settings.runs} split(s) · {result.settings.testSize*100}% requested holdout · {result.settings.rowCount} generated rows</p>
      {result.issues.length ? <ul>{result.issues.map(i=><li key={i}>{i}</li>)}</ul> :
        <><p>Column names, types and order match.</p><button disabled={busy} onClick={run}>{busy?'Running benchmark…':'Run recipe on this dataset'}</button></>}
      {error && <p role="alert">{error}</p>}</section>}
  </section>;
}
