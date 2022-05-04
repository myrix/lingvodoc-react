import React from "react";
import PropTypes from "prop-types";
import { compose, pure } from "recompose";

import { chooseTranslation as T } from "api/i18n";
import { compositeIdToString as id2str } from "utils/compositeId";

/* ----------- PROPS ----------- */
const classNames = {
  main: "langs-nav-list__item",
  letter: "langs-nav-list__letter",
  list: "langs-nav-list__item-list",
  innerItem: "langs-nav-list__inner-item",
  button: "langs-nav-list__button"
};

/* ----------- ENHANCERS ----------- */
const enhance = compose(pure);

/* ----------- COMPONENT ----------- */
const ListItem = ({ data, onLangSelect }) => {
  const letter = data[0];
  const list = data[1];

  const itemList = list.map((lang, index, arr) => {
    const thinSpace = "\u2009";
    const translation = lang.translation;

    let text = null;
    if (!lang.dictionary_count) {
      text = `${translation} [${lang.corpus_count}]`;
    } else if (!lang.corpus_count) {
      text = `${translation} [${lang.dictionary_count}]`;
    } else {
      text = `${translation} [${lang.dictionary_count}${thinSpace}|${thinSpace}${lang.corpus_count}]`;
    }

    const id_str = id2str(lang.id);

    return (
      <li key={id_str} className={classNames.innerItem}>
        <button className={classNames.button} data-id={id_str} data-value={translation} onClick={onLangSelect}>
          {text}
        </button>
        {`${index !== arr.length - 1 ? ", " : ""}`}
      </li>
    );
  });

  return (
    <div>
      {itemList.length > 0 ? (
        <div className={classNames.main}>
          <div className={classNames.letter}>{letter}</div>
          <ul className={classNames.list}>{itemList}</ul>
        </div>
      ) : null}
    </div>
  );
};

/* ----------- PROPS VALIDATION ----------- */
ListItem.propTypes = {
  data: PropTypes.array.isRequired,
  onLangSelect: PropTypes.func.isRequired
};

export default enhance(ListItem);
