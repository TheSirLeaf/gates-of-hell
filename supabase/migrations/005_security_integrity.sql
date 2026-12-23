-- =====================================================================
-- Gates of Hell — identidade confiável e integridade dos dados
-- Rode depois do 004. Idempotente.
--
--  1. O nome do autor nas mensagens/forjas vem SEMPRE do perfil (ninguém se passa por outra pessoa).
--  2. Mensagens e forjas só podem citar personagens do próprio autor.
--  3. Cartões de forja só existem se houver um resultado de forja correspondente.
--  4. Valores absurdos de forja e mensagens gigantes são recusados pelo banco.
--
-- As restrições (CHECK) entram como NOT VALID: valem para dados NOVOS e não quebram
-- linhas antigas que você já tenha (por exemplo, testes).
-- =====================================================================

-- ---------- Regras da forja espelhadas no banco ----------------------
-- (precisam bater com web/src/forge/logic.ts — há um teste que confere)
create or replace function public.forge_expected_tests(p_rarity text, p_metal text, p_components int)
returns int
language sql
immutable
set search_path = ''
as $$
  select (case p_rarity
            when 'Comum' then 3 when 'Rara' then 5 when 'Lendária' then 9
            when 'Heróica' then 17 when 'Mítica' then 23 when 'Divina' then 46 end)
       + (case p_metal
            when 'Ferro' then 1 when 'Aço' then 2 when 'Mithril' then 3
            when 'Adamantita' then 4 when 'Oricalco' then 5 end)
       + p_components;
$$;

create or replace function public.forge_base_durability(p_metal text)
returns int
language sql
immutable
set search_path = ''
as $$
  select case p_metal
    when 'Ferro' then 3 when 'Aço' then 6 when 'Mithril' then 12
    when 'Adamantita' then 24 when 'Oricalco' then 48 end;
$$;

alter table public.forge_results drop constraint if exists forge_results_valid;
alter table public.forge_results
  add constraint forge_results_valid check (
    public.forge_expected_tests(rarity, metal, components) is not null
    and public.forge_base_durability(metal) is not null
    and components between 0 and 5
    and skill_level between 1 and 5
    and tests = public.forge_expected_tests(rarity, metal, components)
    and perfects >= 0 and betters >= 0 and goods >= 0 and misses >= 0 and criticals >= 0
    and perfects + betters + goods + misses + criticals = tests
    and damage_bonus = perfects
    and durability = greatest(0, public.forge_base_durability(metal) + betters + perfects - criticals)
    and (case when rarity = 'Divina' then divine_ok is not null and divine_ok = (perfects = tests)
              else divine_ok is null end)
    and jsonb_typeof(timeline) = 'array'
    and jsonb_array_length(timeline) = tests
    and char_length(weapon) between 1 and 40
  ) not valid;

-- ---------- Tamanho das mensagens ------------------------------------
alter table public.messages drop constraint if exists messages_rolls_size;
alter table public.messages
  add constraint messages_rolls_size check (
    rolls is null
    or (jsonb_typeof(rolls) = 'array' and jsonb_array_length(rolls) <= 50 and pg_column_size(rolls) <= 30000)
  ) not valid;

alter table public.messages drop constraint if exists messages_payload_size;
alter table public.messages
  add constraint messages_payload_size check (payload is null or pg_column_size(payload) <= 8000) not valid;

-- ---------- Mensagens: identidade e coerência ------------------------
create or replace function public.trg_messages_sanitize()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare nm text;
begin
  select display_name into nm from public.profiles where id = new.author_id;
  if nm is null then raise exception 'Perfil não encontrado.'; end if;
  new.author_name := nm;  -- nunca confia no nome vindo do navegador

  if new.character_id is not null and not exists (
    select 1 from public.characters c where c.id = new.character_id and c.owner_id = new.author_id
  ) then
    new.character_id := null;
  end if;

  if new.kind = 'roll' then
    if new.rolls is null then raise exception 'Rolagem sem resultado.'; end if;
  else
    new.rolls := null;
  end if;

  if new.kind = 'forge' then
    -- o cartão só é aceito se o resultado correspondente acabou de ser gravado em forge_results
    if new.payload is null or not exists (
      select 1 from public.forge_results f
      where f.author_id = new.author_id
        and f.created_at > now() - interval '2 minutes'
        and f.weapon = new.payload ->> 'weapon'
        and f.rarity = new.payload ->> 'rarity'
        and f.metal = new.payload ->> 'metal'
        and f.tests = (new.payload ->> 'tests')::int
        and f.perfects = (new.payload ->> 'perfects')::int
        and f.betters = (new.payload ->> 'betters')::int
        and f.criticals = (new.payload ->> 'criticals')::int
    ) then
      raise exception 'Cartão de forja sem resultado correspondente.';
    end if;
    new.secret := false;
  else
    new.payload := null;
  end if;

  return new;
end;
$$;

drop trigger if exists messages_sanitize on public.messages;
create trigger messages_sanitize
  before insert on public.messages
  for each row execute function public.trg_messages_sanitize();

-- ---------- Forjas: identidade ---------------------------------------
create or replace function public.trg_forge_sanitize()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare nm text; cn text;
begin
  select display_name into nm from public.profiles where id = new.author_id;
  if nm is null then raise exception 'Perfil não encontrado.'; end if;
  new.author_name := nm;

  select c.name into cn from public.characters c where c.id = new.character_id and c.owner_id = new.author_id;
  if cn is null then
    new.character_id := null;
    new.character_name := '';
  else
    new.character_name := cn;
  end if;
  return new;
end;
$$;

drop trigger if exists forge_sanitize on public.forge_results;
create trigger forge_sanitize
  before insert on public.forge_results
  for each row execute function public.trg_forge_sanitize();
